---
title: "srtp-lime-image 图像解释的理解与复现"
date: 2023-08-11
category: "课外实验"
tags: ["srtp"]
description: "在上一篇博客srtp-lime文本解释的理解与复现中，我整理了LIME算法的原理及在文本分类模型中的应用。本篇博客主要介绍基于keras框架下的图像分析。"
---
## LIME算法：图像分类解释器

### 引言：

在上一篇博客[*srtp-lime文本解释的理解与复现*](/blog/srtp-lime-text/)中，我整理了LIME算法的原理及在文本分类模型中的应用。本篇博客主要介绍基于keras框架下的图像分析。

### 具体步骤

1、要实现LIME解释器在图像分类模型中的应用，首先要有一个已经建模完成的图像分类模型，这里参考lime算法的GitHub实例，基于keras框架下载Google Inception net-v3深度神经网络模型。

```python
#加载需要的包
import os
import keras
from keras.applications import inception_v3 as inc_net
from keras.preprocessing import image
from keras.applications.imagenet_utils import decode_predictions
from skimage.io import imread
import matplotlib.pyplot as plt
import numpy as np
print('Notebook run using keras:', keras.__version__)

#下载Google Inception net-v3深度神经网络模型
inet_model = inc_net.InceptionV3()
```

2、编写transform\_img\_fn函数，完成对图像的数据预处理：

```python
#对待分类图像进行数据预处理
def transform_img_fn(path_list):
    out = []
    for img_path in path_list:
        img = image.load_img(img_path, target_size=(299, 299))
        x = image.img_to_array(img)
        x = np.expand_dims(x, axis=0)
        x = inc_net.preprocess_input(x)
        out.append(x)
    return np.vstack(out)
```

之后读取图像，输出预测结果

```python
images = transform_img_fn([os.path.join('./','cat.jpg')])#加载图像后直接进行数据处理
plt.imshow(images[0] / 2 + 0.5)
preds = inet_model.predict(images)
for x in decode_predictions(preds)[0]:
    print(x)#输出预测结果
```

这里读取的图像是表哥家的可爱小猫:cat:

![cat](/posts/srtp-lime-image/cat.jpg)

![1](/posts/srtp-lime-image/1.jpg)

结果如上图所示

3、查看解释结果

```python
#加载lime包
import lime
from lime import lime_image

explainer = lime_image.LimeImageExplainer()
x=images[0].astype(np.double) #lime要求numpy array
explanation = explainer.explain_instance(x, inet_model.predict, top_labels=5, hide_color=0, num_samples=1000)

from skimage.segmentation import mark_boundaries
temp, mask = explanation.get_image_and_mask(explanation.top_labels[1], positive_only=True, num_features=5, hide_rest=True)
plt.imshow(mark_boundaries(temp / 2 + 0.5, mask))
plt.show()
```

这里我们查看预测概率最高结果：波斯猫的解释情况

![2](/posts/srtp-lime-image/2.jpg)
