---
title: "Dive into Deep Learning 笔记（一）：预备知识"
date: 2024-10-31
category: "沉淀"
tags: ["ML&DL"]
description: "《动手学深度学习》预备知识章节的笔记：张量操作、广播机制、索引切片与原地运算。"
---
## 一、预备知识

### 1、数据操作

**引入Pytorch库：**

```python
import torch
```

**为张量中每个元素赋予确定值**：如下

```python
torch.tensor([[2, 1, 4, 3], [1, 2, 3, 4], [4, 3, 2, 1]])
```

**符号**：求幂运算。

对于任意具有相同形状的张量， 常见的标准算术运算符（`+`、`-`、`*`、`/`和`**`）都可以被升级为按元素运算。 我们可以在同一形状的任意两个张量上调用按元素操作。

```python
torch.exp(x)
#结果是tensor([2.7183e+00, 7.3891e+00, 5.4598e+01, 2.9810e+03]) 对应元素以e为底求幂
```

**张量连结（concatenate）**：分别进行沿行（轴0）、沿列（轴1）的连结

```python
X = torch.arange(12, dtype=torch.float32).reshape((3,4))
Y = torch.tensor([[2.0, 1, 4, 3], [1, 2, 3, 4], [4, 3, 2, 1]])
torch.cat((X, Y), dim=0), torch.cat((X, Y), dim=1)
```

结果为：

```python
(tensor([[ 0.,  1.,  2.,  3.],
         [ 4.,  5.,  6.,  7.],
         [ 8.,  9., 10., 11.],
         [ 2.,  1.,  4.,  3.],
         [ 1.,  2.,  3.,  4.],
         [ 4.,  3.,  2.,  1.]]),
 tensor([[ 0.,  1.,  2.,  3.,  2.,  1.,  4.,  3.],
         [ 4.,  5.,  6.,  7.,  1.,  2.,  3.,  4.],
         [ 8.,  9., 10., 11.,  4.,  3.,  2.,  1.]]))
```

**通过*逻辑运算符*构建二元张量**：以`X == Y`为例： 对于每个位置，如果`X`和`Y`在该位置相等，则新张量中相应项的值为1（True）。 这意味着逻辑语句`X == Y`在该位置处为真，否则该位置为0（False）

**对两个矩阵广播**：如a为\[\[0\],\[1\],\[2\]\]，b为\[\[0,1\]\],即a为3×1矩阵，b为1×2矩阵，进行a+b运算得到3×2矩阵。矩阵a复制列，矩阵b复制行，之后按元素相加。

```python
tensor([[0, 1],
        [1, 2],
        [2, 3]])
```

**索引和切片**：与任何Python数组一样：第一个元素的索引是0，最后一个元素索引是-1； 可以指定范围以包含第一个元素和最后一个之前的元素。如可以用`[-1]`选择最后一个元素，可以用`[1:3]`选择第二个和第三个元素。如果我们想为多个元素赋值相同的值，我们只需要索引所有元素，然后为它们赋值。 例如，`[0:2, :]`访问第1行和第2行，其中“:”代表沿轴1（列）的所有元素。 虽然我们讨论的是矩阵的索引，但这也适用于向量和超过2个维度的张量。

**原地操作节省内存**：可以使用切片表示法将操作的结果分配给先前分配的数组，例如`Y[:] = <expression>`

```python
Z = torch.zeros_like(Y)
print('id(Z):', id(Z))
Z[:] = X + Y
print('id(Z):', id(Z))
```

```python
id(Z): 140327634811696
id(Z): 140327634811696
```

如果在后续计算中没有重复使用`X`， 我们也可以使用`X[:] = X + Y`或`X += Y`来减少操作的内存开销。

**转换为其他Python对象：**

```python
A = X.numpy()
B = torch.tensor(A)
type(A), type(B)
```

```none
(numpy.ndarray, torch.Tensor)
```

要将大小为1的张量转换为Python标量，我们可以调用`item`函数或Python的内置函数。

```python
a = torch.tensor([3.5])
a, a.item(), float(a), int(a)
```

```python
(tensor([3.5000]), 3.5, 3.5, 3)
```

### 2、数据预处理

为了能用深度学习来解决现实世界的问题，我们经常从预处理原始数据开始， 而不是从那些准备好的张量格式数据开始。 在Python中常用的数据分析工具中，我们通常使用`pandas`软件包。 像庞大的Python生态系统中的许多其他扩展包一样，`pandas`可以与张量兼容。

#### （1）读取数据集

**os.path.join()**：可以将多个传入路径组合为一个路径。实际上是将传入的几个字符串用系统的分隔符连接起来，组合成一个新的字符串，所以一般的用法是将第一个参数作为父目录，之后每一个参数即使下一级目录，从而组合成一个新的符合逻辑的路径。但如果传入路径中存在一个“绝对路径”格式的字符串，且这个字符串不是函数的第一个参数，那么其他在这个参数之前的所有参数都会被丢弃，余下的参数再进行组合。更准确地说，只有最后一个“绝对路径”及其之后的参数才会体现在返回结果中。

```python
import os

os.makedirs(os.path.join('..', 'data'), exist_ok=True)
data_file = os.path.join('..', 'data', 'house_tiny.csv')
with open(data_file, 'w') as f:
    f.write('NumRooms,Alley,Price\n')  # 列名
    f.write('NA,Pave,127500\n')  # 每行表示一个数据样本
    f.write('2,NA,106000\n')
    f.write('4,NA,178100\n')
    f.write('NA,NA,140000\n')
    
import pandas as pd

data = pd.read_csv(data_file)
print(data)
```

```none
   NumRooms Alley   Price
0       NaN  Pave  127500
1       2.0   NaN  106000
2       4.0   NaN  178100
3       NaN   NaN  140000
```

#### （2）处理缺失值

“NaN”项代表缺失值。 为了处理缺失的数据，典型的方法包括*插值法*和*删除法*， 其中插值法用一个替代值弥补缺失值，而删除法则直接忽略缺失值。通过位置索引`iloc`，我们将`data`分成`inputs`和`outputs`， 其中前者为`data`的前两列，而后者为`data`的最后一列。 对于`inputs`中缺少的数值，我们用同一列的均值替换“NaN”项。

```python
inputs, outputs = data.iloc[:, 0:2], data.iloc[:, 2]
inputs = inputs.fillna(inputs.mean()) #fillna():填充空值
print(inputs)
```

```none
   NumRooms Alley
0       3.0  Pave
1       2.0   NaN
2       4.0   NaN
3       3.0   NaN
```

对于`inputs`中的类别值或离散值，我们将“NaN”视为一个类别。 由于“巷子类型”（“Alley”）列只接受两种类型的类别值“Pave”和“NaN”， `pandas`可以自动将此列转换为列“Alley\_Pave”和“Alley\_nan”。 巷子类型为“Pave”的行会将“Alley\_Pave”的值设置为1，“Alley\_nan”的值设置为0。 缺少巷子类型的行会将“Alley\_Pave”和“Alley\_nan”分别设置为0和1。

**注：get\_dummies函数**：将离散特征转化为one hot编码，将每个离散取值看作状态。

dummy\_na : bool, default False。增加一列表示空缺值，如果False就忽略空缺值。

```python
inputs = pd.get_dummies(inputs, dummy_na=True)
print(inputs)
```

```none
   NumRooms  Alley_Pave  Alley_nan
0       3.0           1          0
1       2.0           0          1
2       4.0           0          1
3       3.0           0          1
```

#### （3）转换为张量格式

现在`inputs`和`outputs`中的所有条目都是数值类型，它们可以转换为张量格式。 当数据采用张量格式后，可以通过在 [2.1节](https://zh-v2.d2l.ai/chapter_preliminaries/ndarray.html#sec-ndarray)中引入的那些张量函数来进一步操作。

```python
import torch

X = torch.tensor(inputs.to_numpy(dtype=float))
y = torch.tensor(outputs.to_numpy(dtype=float))
X, y
```

```none
(tensor([[3., 1.],
         [2., 0.],
         [4., 0.],
         [3., 0.]], dtype=torch.float64),
 tensor([127500., 106000., 178100., 140000.], dtype=torch.float64))
```

补充：dropna（）函数会删除含有缺失值的项。

### 3、线性代数

#### （1）标量

torch.tensor()

#### （2）向量

向量可以被视为标量值组成的列表。 这些标量值被称为向量的*元素*（element）或*分量*（component）。人们通过一维张量表示向量。一般来说，张量可以具有任意长度，取决于机器的内存限制。

```python
x = torch.arange(4)
x
```

```none
tensor([0, 1, 2, 3])
```

在代码中，我们通过张量的索引来访问任一元素。

##### 向量长度、维度和形状

长度len(x) shape表示张量沿每个轴的长度（维数）

```python
x.shape
```

```none
torch.Size([4])
```

*向量*或*轴*的维度被用来表示*向量*或*轴*的长度，即向量或轴的元素数量。 然而，张量的维度用来表示张量具有的轴数。 在这个意义上，张量的某个轴的维数就是这个轴的长度

#### （3）矩阵

A.T表示矩阵A的转置矩阵

对于对称矩阵B， B==B.T得到如下结果

```none
tensor([[True, True, True],
        [True, True, True],
        [True, True, True]])
```

#### （4）张量 更高维度的矩阵

给定具有相同形状的任意两个张量，任何按元素二元运算的结果都将是相同形状的张量。

```python
A = torch.arange(20, dtype=torch.float32).reshape(5, 4)
B = A.clone()  # 通过分配新内存，将A的一个副本分配给B
A, A + B
```

```none
(tensor([[ 0.,  1.,  2.,  3.],
         [ 4.,  5.,  6.,  7.],
         [ 8.,  9., 10., 11.],
         [12., 13., 14., 15.],
         [16., 17., 18., 19.]]),
 tensor([[ 0.,  2.,  4.,  6.],
         [ 8., 10., 12., 14.],
         [16., 18., 20., 22.],
         [24., 26., 28., 30.],
         [32., 34., 36., 38.]])
```

乘法运算也是一样 不改变张量形状

```python
A * B
```

```none
tensor([[  0.,   1.,   4.,   9.],
        [ 16.,  25.,  36.,  49.],
        [ 64.,  81., 100., 121.],
        [144., 169., 196., 225.],
        [256., 289., 324., 361.]])
```

此外，将张量乘以或加上一个标量不会改变张量的形状，其中张量的每个元素都将与标量相加或相乘。

```python
a = 2
X = torch.arange(24).reshape(2, 3, 4)
a + X, a * X ,(a * X).shape
```

```none
(tensor([[[ 2,  3,  4,  5],
          [ 6,  7,  8,  9],
          [10, 11, 12, 13]],
 
         [[14, 15, 16, 17],
          [18, 19, 20, 21],
          [22, 23, 24, 25]]]),
 tensor([[[ 0,  2,  4,  6],
          [ 8, 10, 12, 14],
          [16, 18, 20, 22]],
 
         [[24, 26, 28, 30],
          [32, 34, 36, 38],
          [40, 42, 44, 46]]]),
 torch.Size([2, 3, 4]))
```

#### （5）降维

A.sum用于张量所有元素求和，调用求和函数会沿所有的轴降低张量的维度，使它变为一个标量。

可以指定张量哪一个轴通过求和来降低维度。以矩阵为例，为了通过求和所有行的元素来降维（轴0），可以在调用函数时指定`axis=0`。 由于输入矩阵沿0轴降维以生成输出向量，因此输入轴0的维数在输出形状中消失。

```python
A_sum_axis0 = A.sum(axis=0)
A_sum_axis0, A_sum_axis0.shape
```

```none
(tensor([40., 45., 50., 55.]), torch.Size([4]))
```

指定`axis=1`将通过汇总所有列的元素降维（轴1）。因此，输入轴1的维数在输出形状中消失。

```python
A_sum_axis1 = A.sum(axis=1)
A_sum_axis1, A_sum_axis1.shape
```

```none
(tensor([ 6., 22., 38., 54., 70.]), torch.Size([5]))
```

也可以使用A.sum(axis = \[0,1\])沿行列对矩阵求和，等价于对所有元素进行求和。

A.mean()用于求平均值，即将总和除以元素。同样，计算平均值的函数也可以沿指定轴降低张量的维度。

```python
A.mean(axis=0), A.sum(axis=0) / A.shape[0]
A.mean(axis = 1), A.sum(axis = 1)/A.shape[1]
```

```none
(tensor([ 8.,  9., 10., 11.]), tensor([ 8.,  9., 10., 11.]))
(tensor([ 1.5000,  5.5000,  9.5000, 13.5000, 17.5000]),
 tensor([ 1.5000,  5.5000,  9.5000, 13.5000, 17.5000]))
```

**非降维求和：sum()函数中添加参数keepdims = True来保持轴数不变。**

```python
sum_A = A.sum(axis=1, keepdims=True)
sum_A
```

```none
tensor([[ 6.],
        [22.],
        [38.],
        [54.],
        [70.]])
```

由于`sum_A`在对每行进行求和后仍保持两个轴，我们可以通过广播将`A`除以`sum_A` 相当于每列都除以sum\_A。

```python
A / sum_A
```

```none
tensor([[0.0000, 0.1667, 0.3333, 0.5000],
        [0.1818, 0.2273, 0.2727, 0.3182],
        [0.2105, 0.2368, 0.2632, 0.2895],
        [0.2222, 0.2407, 0.2593, 0.2778],
        [0.2286, 0.2429, 0.2571, 0.2714]])
```

**cumsum()函数**：沿某个轴计算元素累计总和，不会沿任何轴降低输入张量的维度。

```python
A.cumsum(axis = 0)
```

```none
tensor([[ 0.,  1.,  2.,  3.],
        [ 4.,  6.,  8., 10.],
        [12., 15., 18., 21.],
        [24., 28., 32., 36.],
        [40., 45., 50., 55.]])
```

#### （6）点积 Dot Product

`torch.dot(x,y)`计算x，y向量的点积（相同位置的按元素乘积的积）

也可以执行按元素乘法后进行求和表示向量的点积，即torch.sum(x \* y)

#### （7）矩阵-向量积 mv:matrix vector

在代码中使用张量表示矩阵-向量积，我们使用`mv`函数。 当我们为矩阵`A`和向量`x`调用`torch.mv(A, x)`时，会执行矩阵-向量积。 注意，`A`的列维数（沿轴1的长度）必须与`x`的维数（其长度）相同。

```python
A.shape, x.shape, torch.mv(A, x)
```

```none
(torch.Size([5, 4]), torch.Size([4]), tensor([ 14.,  38.,  62.,  86., 110.]))
```

#### （8）矩阵-矩阵乘法 mm ：matrix matrix

在下面的代码中，我们在`A`和`B`上执行矩阵乘法。 这里的`A`是一个5行4列的矩阵，`B`是一个4行3列的矩阵。 两者相乘后，我们得到了一个5行3列的矩阵。

```python
B = torch.ones(4, 3)
torch.mm(A, B)
```

```none
tensor([[ 6.,  6.,  6.],
        [22., 22., 22.],
        [38., 38., 38.],
        [54., 54., 54.],
        [70., 70., 70.]])
```

#### （9）范数

线性代数中最有用的一些运算符是*范数*（norm）。 非正式地说，向量的*范数*是表示一个向量有多大。 这里考虑的*大小*（size）概念不涉及维度，而是分量的大小。

**欧几里得距离：L2范数** 向量元素平方和的平方根

其中，在L2范数中常常省略下标2，也就是说‖x‖等同于‖x‖2。 在代码中，我们可以按如下方式计算向量的L2范数。

```python
u = torch.tensor([3.0, -4.0, 12.0])
torch.norm(u)
```

```none
tensor(13.)
```

**L1范数**：向量元素的绝对值之和。将绝对值函数和按元素求和形式组合。

```python
torch.abs(u).sum()
```

```none
tensor(19.)
```

<strong>Frobenius范数（Frobenius norm）</strong>是矩阵元素平方和的平方根：

```python
torch.norm(torch.ones((4, 9)))
```

```none
tensor(6.)
```

**习题：考虑一个具有形状(2,3,4)的张量，在轴0、1、2上的求和输出是什么形状?**

答：分别是3×4，2×4，2×3的矩阵

### 4、微积分

```python
%matplotlib inline #直接将图片画在jupyter notebook里面
```

#### （1）导数和微分

```python
%matplotlib inline
import numpy as np
from matplotlib_inline import backend_inline
from matplotlib import pyplot as plt
import d2l

def f(x):
    return 3 * x ** 2 - 4 * x
```

定义函数f(x)=3x^2 - 4x

```python
def numerical_lim(f, x, h):
    return (f(x + h) - f(x)) / h

h = 0.1
for i in range(5):
    print(f'h={h:.5f}, numerical limit={numerical_lim(f, 1, h):.5f}')
    h *= 0.1
```

numerical\_lim函数定义导数值

为了对导数的这种解释进行可视化，我们将使用`matplotlib`， 这是一个Python中流行的绘图库。 要配置`matplotlib`生成图形的属性，我们需要定义几个函数。 在下面，`use_svg_display`函数指定`matplotlib`软件包输出svg图表以获得更清晰的图像。

注释`#@save`是一个特殊的标记，会将对应的函数、类或语句保存在`d2l`包中。 因此，以后无须重新定义就可以直接调用它们（例如，`d2l.use_svg_display()`）。

```python
def use_svg_display():  #@save
    """使用svg格式在Jupyter中显示绘图"""
    backend_inline.set_matplotlib_formats('svg')
```

定义`set_figsize`函数来设置图表大小。

```python
def set_figsize(figsize=(3.5, 2.5)):  #@save
    """设置matplotlib的图表大小"""
    use_svg_display()
    plt.rcParams['figure.figsize'] = figsize
```

下面的`set_axes`函数用于设置由`matplotlib`生成图表的轴的属性。

```python
#@save
def set_axes(axes, xlabel, ylabel, xlim, ylim, xscale, yscale, legend):
    """设置matplotlib的轴"""
    axes.set_xlabel(xlabel) #设置标签
    axes.set_ylabel(ylabel)
    axes.set_xscale(xscale) #设置比例尺
    axes.set_yscale(yscale)
    axes.set_xlim(xlim) #设置范围
    axes.set_ylim(ylim)
    if legend: #如果提供了 legend 参数，就会为图表添加图例。
        axes.legend(legend)
    axes.grid() #启用网格线。
```

通过这三个用于图形配置的函数，定义一个`plot`函数来简洁地绘制多条曲线， 因为我们需要在整个书中可视化许多曲线。

```python
#@save
def plot(X, Y=None, xlabel=None, ylabel=None, legend=None, xlim=None,
         ylim=None, xscale='linear', yscale='linear',
         fmts=('-', 'm--', 'g-.', 'r:'), figsize=(3.5, 2.5), axes=None):
    """绘制数据点"""
    if legend is None:
        legend = []

    set_figsize(figsize)
    axes = axes if axes else plt.gca()

    # 如果X有一个轴，输出True
    def has_one_axis(X):
        return (hasattr(X, "ndim") and X.ndim == 1 or isinstance(X, list)
                and not hasattr(X[0], "__len__"))
    """ 如果 X 只有一个轴，则将其转为列表。如果 Y 为 None，则 X 和 Y 都为 X 的值。如果 Y 只有一个轴，则将其转为列表。如果 X 和 Y 的长度不一致，则将 X 扩展到 Y 的长度。"""
    if has_one_axis(X):
        X = [X]
    if Y is None:
        X, Y = [[]] * len(X), X
    elif has_one_axis(Y):
        Y = [Y]
    if len(X) != len(Y):
        X = X * len(Y)
    axes.cla() #使用 axes.cla() 清除当前轴上的内容。
    for x, y, fmt in zip(X, Y, fmts):
        if len(x):
            axes.plot(x, y, fmt)
        else:
            axes.plot(y, fmt)
    set_axes(axes, xlabel, ylabel, xlim, ylim, xscale, yscale, legend)
```

$$  
绘 制 函 数 u = f(x)及 其在x=1处的切线y=2x-3， 其中系数2是切线的斜率。  
$$

函数和切线如下图所示

```python
x = np.arange(0, 3, 0.1)
plot(x, [f(x), 2 * x - 3], 'x', 'f(x)', legend=['f(x)', 'Tangent line (x=1)'])
```

#### （2）偏导数与梯度

$$  
偏导数：\\frac{\\partial y} {\\partial x\_{i}} = \\lim\_{h\\rightarrow0} \\frac {f(x\_{1},…,x\_{i-1},x\_i+h,x\_{i+1},…,x\_{n})-f(x\_1,…,x\_i,…,x\_n)}{h}  
$$

可以简单将其他变量看作为常数。

梯度：连结一个多元函数对其所有变量的偏导数，以得到该函数的*梯度*（gradient）向量  
$$  
设函数f:R^n\\rightarrow R的输入是n维向量x = \[x\_1,x\_2,…,x\_n\]^T,且输出是一个标量。  
$$

$$  
函数f(x)相对于x的梯度是一个包含n个偏导数的向量：  
\\nabla\_x f(x) = \[\\frac{\\partial f(x)}{\\partial x\_1},\\frac{\\partial f(x)}{\\partial x\_2},…,\\frac{\\partial f(x)}{\\partial x\_n}\]^T  
$$

$$  
其中\\nabla\_xf(x)通常在没有歧义时被\\nabla f(x)取代  
$$

#### （3）链式法则

### 5、自动微分

深度学习框架通过自动计算导数，即*自动微分*（automatic differentiation）来加快求导。 实际中，根据设计好的模型，系统会构建一个*计算图*（computational graph）， 来跟踪计算是哪些数据通过哪些操作组合起来产生输出。 自动微分使系统能够随后反向传播梯度。 这里，**反向传播（backpropagate）意味着跟踪整个计算图，填充关于每个参数的偏导数。**

#### （1）作为一个演示例子，假设我们想对函数

$$  
y = 2x^Tx  
$$

关于列向量x求导。 首先，我们创建变量`x`并为其分配一个初始值。

```python
import torch

x = torch.arange(4.0)
x
```

在我们计算y关于x的梯度之前，需要一个地方来存储梯度。 重要的是，我们不会在每次对一个参数求导时都分配新的内存。 因为我们经常会成千上万次地更新相同的参数，每次都分配新的内存可能很快就会将内存耗尽。 注意，**一个标量函数关于向量x的梯度是向量，并且与x具有相同的形状。**

```python
x.requires_grad_(True)  # 等价于x=torch.arange(4.0,requires_grad=True)
x.grad  # 默认值是None
```

现在计算y

```python
y = 2 * torch.dot(x, x)
y
```

```none
tensor(28., grad_fn=<MulBackward0>)
```

`x`是一个长度为4的向量，计算`x`和`x`的点积，得到了我们赋值给`y`的标量输出。 接下来，通过调用**反向传播函数**来自动计算`y`关于`x`每个分量的梯度，并打印这些梯度。

```python
y.backward()
x.grad
```

```none
tensor([ 0.,  4.,  8., 12.])
```

$$  
y = 2x^Tx的梯度应该为y = 4x，进行检验  
$$

```python
x.grad == 4*x
```

```none
tensor([True, True, True, True])
```

现在去计算x的另一个函数：

```python
# 在默认情况下，PyTorch会累积梯度，我们需要清除之前的值
x.grad.zero_()
y = x.sum()
y.backward()
x.grad
```

```none
tensor([1., 1., 1., 1.])
```

#### （2）非标量变量反向传播

当`y`不是标量时，向量`y`关于向量`x`的导数的最自然解释是一个矩阵。 对于高阶和高维的`y`和`x`，求导的结果可以是一个高阶张量。

然而，虽然这些更奇特的对象确实出现在高级机器学习中（包括深度学习中）， 但当调用向量的反向计算时，我们通常会试图计算一批训练样本中每个组成部分的损失函数的导数。 这里，我们的目的不是计算微分矩阵，而是单独计算批量中每个样本的偏导数之和。

```python
# 对非标量调用backward需要传入一个gradient参数，该参数指定微分函数关于self的梯度。
# 本例只想求偏导数的和，所以传递一个1的梯度是合适的
x.grad.zero_()
y = x * x
# 等价于y.backward(torch.ones(len(x)))
y.sum().backward()
x.grad
```

```none
tensor([0., 2., 4., 6.])
```

#### （3）分离计算

有时，我们希望将某些计算移动到记录的计算图之外。 例如，假设`y`是作为`x`的函数计算的，而`z`则是作为`y`和`x`的函数计算的。 想象一下，我们想计算`z`关于`x`的梯度，但由于某种原因，希望将`y`视为一个常数， 并且只考虑到`x`在`y`被计算后发挥的作用。

这里可以分离`y`来返回一个新变量`u`，该变量与`y`具有相同的值， 但丢弃计算图中如何计算`y`的任何信息。 换句话说，梯度不会向后流经`u`到`x`。 因此，下面的反向传播函数计算`z=u*x`关于`x`的偏导数，同时将`u`作为常数处理， 而不是`z=x*x*x`关于`x`的偏导数。

`detach()` 方法用于返回一个新的 Tensor，这个 Tensor 和原来的 Tensor 共享相同的内存空间，但是不会被计算图所追踪，也就是说它不会参与反向传播，不会影响到原有的计算图。

```python
x.grad.zero_()
y = x * x
u = y.detach()
z = u * x

z.sum().backward()
x.grad == u
```

```none
tensor([True, True, True, True])
```

由于记录了`y`的计算结果，我们可以随后在`y`上调用反向传播， 得到`y=x*x`关于的`x`的导数，即`2*x`。

```python
x.grad.zero_()
y.sum().backward()
x.grad == 2 * x
```

```none
tensor([True, True, True, True])
```

#### （4）Python控制流的梯度计算

使用自动微分的一个好处是： 即使构建函数的计算图需要通过Python控制流（例如，条件、循环或任意函数调用），我们仍然可以计算得到的变量的梯度。 在下面的代码中，`while`循环的迭代次数和`if`语句的结果都取决于输入`a`的值。

```python
def f(a):
    b = a * 2
    while b.norm() < 1000:
        b = b * 2
    if b.sum() > 0:
        c = b
    else:
        c = 100 * b
    return c
```

接下来计算梯度

```python
a = torch.randn(size=(), requires_grad=True)
d = f(a)
d.backward()
```

我们现在可以分析上面定义的`f`函数。 请注意，它在其输入`a`中是分段线性的。 换言之，对于任何`a`，存在某个常量标量`k`，使得`f(a)=k*a`，其中`k`的值取决于输入`a`，因此可以用`d/a`验证梯度是否正确。

```python
a.grad == d / a
```

```none
tensor(True)
```

#### （5）小结

-   深度学习框架可以自动计算导数：我们首先将梯度附加到想要对其计算偏导数的变量上，然后记录目标值的计算，执行它的反向传播函数，并访问得到的梯度。

### 6、概率

#### （1）基本概率论

首先，我们导入必要的软件包。

```python
%matplotlib inline
import torch
from torch.distributions import multinomial
```

在统计学中，我们把从概率分布中抽取样本的过程称为*抽样*（sampling）。 笼统来说，可以把*分布*（distribution）看作对事件的概率分配， 稍后我们将给出的更正式定义。 将概率分配给一些离散选择的分布称为*多项分布*（multinomial distribution）。

为了抽取一个样本，即掷骰子，我们只需传入一个概率向量。 输出是另一个相同长度的向量：它在索引i处的值是采样结果中i出现的次数。

```python
fair_probs = torch.ones([6]) / 6
multinomial.Multinomial(1, fair_probs).sample()
```

```none
tensor([0., 1., 0., 0., 0., 0.])
```

在估计一个骰子的公平性时，我们希望从同一分布中生成多个样本。 如果用Python的for循环来完成这个任务，速度会慢得惊人。 因此我们使用深度学习框架的函数同时抽取多个样本，得到我们想要的任意形状的独立样本数组。

```python
multinomial.Multinomial(10, fair_probs).sample()
```

```none
tensor([0., 2., 2., 0., 2., 4.])
```

现在我们知道如何对骰子进行采样，我们可以模拟1000次投掷。 然后，我们可以统计1000次投掷后，每个数字被投中了多少次。 具体来说，我们计算相对频率，以作为真实概率的估计。

```python
counts = multinomial.Multinomial(1000, fair_probs).sample()
counts/1000
```

```none
tensor([0.1640, 0.1620, 0.1820, 0.1640, 0.1500, 0.1780])
```

### 7、查阅文档

#### （1）查找模块中所有函数和类

```python
import torch

print(dir(torch.distributions))
```

#### （2）查找特定函数、类的用法

有关如何使用给定函数或类的更具体说明，可以调用`help`函数。 例如，我们来查看张量`ones`函数的用法。

```python
help(torch.ones)
```
