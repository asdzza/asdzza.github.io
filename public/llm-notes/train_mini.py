import torch
from torch import nn
from torch.nn import functional as F
from attention import CausalMHA

torch.manual_seed(42)
torch.set_num_threads(1)
alphabet = "0123456789^:."
V, T, C, H = len(alphabet), 10, 64, 4

def encode(text):
    return [alphabet.index(ch) for ch in text]

def decode(ids):
    return "".join(alphabet[i] for i in ids.tolist())

# Every possible four-digit code, including leading zeros
def sample(n):
    s = f"{n:04d}"
    return encode("^" + s + ":" + s + ".")

rows = torch.tensor([sample(i) for i in range(10000)])
rows = rows[torch.randperm(len(rows))]
train, valid = rows[:9000], rows[9000:]

class Block(nn.Module):
    def __init__(self):
        super().__init__()
        self.norm1 = nn.LayerNorm(C)
        self.attn = CausalMHA(C, H)
        self.norm2 = nn.LayerNorm(C)
        self.ffn = nn.Sequential(
            nn.Linear(C, 4*C), nn.GELU(), nn.Linear(4*C, C))

    def forward(self, x):
        x = x + self.attn(self.norm1(x))
        return x + self.ffn(self.norm2(x))

class MiniLM(nn.Module):
    def __init__(self):
        super().__init__()
        self.tok = nn.Embedding(V, C)
        self.pos = nn.Embedding(T, C)
        self.blocks = nn.Sequential(Block(), Block())
        self.norm = nn.LayerNorm(C)
        self.head = nn.Linear(C, V, bias=False)

    def forward(self, ids):
        t = ids.size(1)
        assert 1 <= t <= T
        pos = torch.arange(t, device=ids.device)
        x = self.tok(ids) + self.pos(pos)
        return self.head(self.norm(self.blocks(x)))

model = MiniLM()
opt = torch.optim.AdamW(model.parameters(), lr=0.003)

def losses(batch):
    logits = model(batch[:, :-1])
    target = batch[:, 1:]
    return F.cross_entropy(logits.transpose(1, 2), target,
                           reduction="none")

@torch.no_grad()
def generate(prefix, count=5):
    model.eval()
    ids = prefix.clone()
    for _ in range(count):
        next_id = model(ids)[:, -1, :].argmax(-1, keepdim=True)
        ids = torch.cat([ids, next_id], dim=1)
    return ids

@torch.no_grad()
def report(step):
    model.eval()
    val = losses(valid)
    result = generate(valid[:, :6])
    good = (result[:, 6:] == valid[:, 6:]).all(dim=1)
    print(step, "val", round(val.mean().item(), 3),
          "copy", round(val[:, 5:9].mean().item(), 3),
          "exact", round(good.float().mean().item(), 3),
          decode(result[0]))

print("params", sum(p.numel() for p in model.parameters()))
report(0)
for step in range(1, 301):
    model.train()
    batch = train[torch.randint(len(train), (64,))]
    opt.zero_grad(set_to_none=True)
    loss = losses(batch).mean()
    loss.backward()
    nn.utils.clip_grad_norm_(model.parameters(), 1.0)
    opt.step()
    if step in (30, 100, 300):
        print("batch", round(loss.item(), 3))
        report(step)
