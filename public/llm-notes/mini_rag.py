# Python 3.9+，保存为 mini_rag.py
from math import log

# 编号、馆区、项目、适用日期、内容。* 表示常规规则。
docs = [
    ("A", "东馆", "闭馆", "*", "21:00"),
    ("B", "东馆", "闭馆", "6月8日", "18:00"),
    ("C", "西馆", "闭馆", "*", "20:00"),
    ("D", "东馆", "借阅上限", "*", "8本"),
    ("E", "西馆", "借阅上限", "*", "5本"),
    ("F", "东馆", "还书箱", "*", "东门"),
]
# 题目、从界面获得的馆区和日期、标准来源及标准答案
tests = [
    ("东馆几点闭馆", "东馆", "6月8日", "B", "18:00"),
    ("东馆几点闭馆", "东馆", "6月9日", "A", "21:00"),
    ("西馆几点关门", "西馆", "6月8日", "C", "20:00"),
    ("能借几本", "东馆", "6月9日", "D", "8本"),
    ("最多借几本", "西馆", "6月9日", "E", "5本"),
    ("东馆还书箱在哪", "东馆", "6月8日", "F", "东门"),
    ("南馆几点闭馆", "南馆", "6月8日", "-", "未知"),
    ("西馆还书箱在哪", "西馆", "6月8日", "-", "未知"),
    ("东馆有打印机吗", "东馆", "6月9日", "-", "未知"),
    ("东馆何时打烊", "东馆", "6月9日", "A", "21:00"),
]

def grams(s):
    return {s[i:i+2] for i in range(len(s)-1)}

index = [grams(d[1] + d[2]) for d in docs]

def search(q, aliases):
    if aliases:
        q = q.replace("关门", "闭馆").replace("借几本", "借阅上限")
    terms = grams(q)
    weights = {t: log((1+len(docs))/(1+sum(t in g for g in index)))+1
               for t in terms}
    scores = [sum(weights[t] for t in sorted(terms & g)) for g in index]
    order = sorted(range(len(docs)), key=lambda i: -scores[i])
    return q, [docs[i] for i in order[:4] if scores[i] > 0]

def answer(q, branch, day, aliases, rerank):
    text, hits = search(q, aliases)
    if rerank:
        hits = [d for d in hits if d[1] == branch and d[2] in text
                and d[3] in ("*", day)]
        hits.sort(key=lambda d: d[3] == "*")
    # 直接取字段，不调用任何生成模型
    return (hits[0][0], hits[0][4]) if hits else ("-", "未知")

for a, r in [(False, False), (True, False), (False, True), (True, True)]:
    errors, unsafe = [], 0
    for i, (q, b, day, source, value) in enumerate(tests, 1):
        predicted = answer(q, b, day, a, r)
        if predicted != (source, value):
            errors.append(i)
        if source == "-" and predicted[0] != "-":
            unsafe += 1
    print(int(a), int(r), len(tests)-len(errors), unsafe, errors)
