import torch
from torch import nn

class CausalMHA(nn.Module):
    def __init__(self, width, heads):
        super().__init__()
        if heads < 1 or width < 1 or width % heads:
            raise ValueError("width must be divisible by heads")
        self.h, self.d = heads, width // heads
        self.qkv = nn.Linear(width, 3 * width, bias=False)
        self.proj = nn.Linear(width, width, bias=False)

    def forward(self, x):
        b, t, c = x.shape
        # (B,T,3C) -> (B,T,3,H,D) -> three (B,H,T,D)
        packed = self.qkv(x).reshape(b, t, 3, self.h, self.d)
        q, k, v = packed.permute(2, 0, 3, 1, 4).unbind(0)
        score = (q @ k.transpose(-2, -1)) / self.d**0.5
        future = torch.ones(t, t, dtype=torch.bool,
                            device=x.device).triu(1)
        score = score.masked_fill(future, float("-inf"))
        weights = score.softmax(dim=-1)
        y = weights @ v
        return self.proj(y.transpose(1, 2).reshape(b, t, c))

def check():
    torch.manual_seed(42)
    torch.set_num_threads(1)
    c, h = 32, 4
    own = CausalMHA(c, h).double()
    ref = nn.MultiheadAttention(c, h, dropout=0.0,
                                bias=False, batch_first=True).double()
    with torch.no_grad():
        ref.in_proj_weight.copy_(own.qkv.weight)
        ref.out_proj.weight.copy_(own.proj.weight)
    close = lambda a,b: torch.testing.assert_close(
        a, b, atol=1e-10, rtol=1e-8)
    for t in (1, 7, 13):
        own.zero_grad()
        ref.zero_grad()
        x = torch.randn(2, t, c, dtype=torch.double,
                        requires_grad=True)
        x_ref = x.detach().clone().requires_grad_()
        mask = torch.ones(t, t, dtype=torch.bool).triu(1)
        y = own(x)
        z, _ = ref(x_ref, x_ref, x_ref, attn_mask=mask,
                   need_weights=False)
        close(y, z)
        g = torch.randn_like(y)
        y.backward(g)
        z.backward(g)
        close(x.grad, x_ref.grad)
        close(own.qkv.weight.grad, ref.in_proj_weight.grad)
        close(own.proj.weight.grad, ref.out_proj.weight.grad)
        if t > 1:
            cut = t // 2
            changed = x.detach().clone()
            changed[:, cut:] = torch.randn_like(changed[:, cut:])
            with torch.no_grad():
                close(own(changed)[:, :cut], y[:, :cut])
        print("PASS", tuple(y.shape))

if __name__ == "__main__":
    check()
