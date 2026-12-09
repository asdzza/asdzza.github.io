---
title: "LIME 文本解释的理解与复现"
date: 2023-08-03
category: "课外实验"
tags: ["srtp"]
description: "Local interpretable model-agnostic explanations (LIME)是通过建立一个局部代理模型来近似解释黑盒模型的预测结果。且并不仅仅是基于…"
---
### 1、关于LIME：

Local interpretable model-agnostic explanations (LIME)是通过建立一个局部代理模型来近似解释黑盒模型的预测结果。且并不仅仅是基于模型的局部数据来构建代理模型，还会产生一些数据扰动 (data variations)，基于原始扰动的数据以及黑盒模型的预测值，建立一个可解释的白盒模型，比如Lasso，决策树等。

### 2、 仿照论文进行简单实验

**所用数据**： *[20 newsgroups dataset](http://scikit-learn.org/stable/datasets/#the-20-newsgroups-text-dataset).*

（1）实验所需要用到的库：

```python
from __future__ import print_function
import lime
import sklearn
import numpy as np
import sklearn
import sklearn.ensemble
import sklearn.metrics
from lime import lime_text
from sklearn.pipeline import make_pipeline #直接输入纯文本就能得到预测结果，相当于是对模型的封装
from lime.lime_text import LimeTextExplainer
```

（2）对数据进行分类 **（二分类 ：atheism/christian）**

```python
from sklearn.datasets import fetch_20newsgroups
categories = ['alt.atheism', 'soc.religion.christian']
newsgroups_train = fetch_20newsgroups(subset='train', categories=categories)
newsgroups_test = fetch_20newsgroups(subset='test', categories=categories)
class_names = ['atheism', 'christian']

vectorizer = sklearn.feature_extraction.text.TfidfVectorizer(lowercase=False)
train_vectors = vectorizer.fit_transform(newsgroups_train.data)
test_vectors = vectorizer.transform(newsgroups_test.data)

rf = sklearn.ensemble.RandomForestClassifier(n_estimators=500)
rf.fit(train_vectors, newsgroups_train.target)

pred = rf.predict(test_vectors)
print(sklearn.metrics.f1_score(newsgroups_test.target, pred, average='binary'))
```

正确率：0.9263157894736843

该分类器获得了很高的 F 分数。20 个新闻组的 sklearn 指南表明，多项式直观贝叶斯通过学习无关内容（如标题）来过度适应该数据集。让我们看看随机森林是否也是如此。

（3）LIME对随机森林进行解释：

```python
c = make_pipeline(vectorizer, rf)
print(c.predict_proba([newsgroups_test.data[0]]))

#创建一个解释器对象，传递class_names一个更漂亮的显示参数

explainer = LimeTextExplainer(class_names=class_names)

idx = 83
exp = explainer.explain_instance(newsgroups_test.data[idx], c.predict_proba, num_features=6)
print('Document id: %d' % idx)
print('Probability(christian) =', c.predict_proba([newsgroups_test.data[idx]])[0,1])
print('True class: %s' % class_names[newsgroups_test.target[idx]])

print(exp.as_list()) #这些加权特征是一个线性模型，它近似于测试示例附近的随机森林分类器的行为。粗略地说，如果我们从文档中删除“Posting”和“Host”，预测应该向相反的类别（基督教）移动约 0.27（两个特征的权重之和）

print('Original prediction:', rf.predict_proba(test_vectors[idx])[0,1])
tmp = test_vectors[idx].copy()
tmp[0,vectorizer.vocabulary_['Posting']] = 0
tmp[0,vectorizer.vocabulary_['Host']] = 0
print('Prediction removing some features:', rf.predict_proba(tmp)[0,1])
print('Difference:', rf.predict_proba(tmp)[0,1] - rf.predict_proba(test_vectors[idx])[0,1])
```

LIME模型下各特征之间呈**线性关系**。

在Jupyter Notebook运行结果如下所示：

![image-20230803142013670](/posts/srtp-lime/image-20230803142013670.png)

（4）可视化解释：

对与基督教相关的解释以matplotlib条形图的形式进行返回，图形结果如下图：

![image-20230803135040224](/posts/srtp-lime/image-20230803135040224.png)

将预测结果可视化，方便进行更深刻的认识：

![image-20230803135811609](/posts/srtp-lime/image-20230803135811609.png)

*试图确定该份文档是关于“基督教”还是“无神论”。 条形图表示给予最相关词的重要性，该词也在文本中突出显示。 颜色表示单词对哪个类别有所贡献（橘色表示“基督教”，蓝色表示“无神论”）*

**可以发现，利用LIME解释器，我们认识到”无神论教“的重要特征是”Posting“(邮件标头的一部分)，这个词与无神论本身并没有太多的联系。这意味着尽管模型准确率很高，但所学习到的特征是错误的。**

### 3、相关参考资料

（1）[LIME算法：模型的可解释性（代码实现）\_进击的挖掘机的博客-CSDN博客](https://blog.csdn.net/weixin_42347070/article/details/106076360)

（2）[marcotcr/lime: Lime: Explaining the predictions of any machine learning classifier (github.com)](https://github.com/marcotcr/lime)
