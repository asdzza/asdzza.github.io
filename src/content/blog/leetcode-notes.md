---
title: "LeetCode 题目总结"
date: 2024-03-10
category: "沉淀"
tags: ["algorithm"]
description: "LeetCode 刷题笔记：数组、链表、动态规划等题型的思路与代码实现。"
---
### 数组

**[189\. 轮转数组](https://leetcode.cn/problems/rotate-array/)**

注意轮转过程中的k取值范围不一定，不mod n会出现数组越界。

```c++
res[i] = nums[(i+n-(k%n)) % n];
```

**[238\. 除自身以外数组的乘积](https://leetcode.cn/problems/product-of-array-except-self/)**

利用索引左侧所有数字的乘积和右侧所有数字的乘积（即前缀与后缀）相乘得到答案，即对于给定索引 ，我们将使用**它左边所有数字的乘积乘以右边所有数字的乘积**。

在 `O(1)` 的额外空间复杂度内完成：使用res数组存储中间计算的变量。从左到右的遍历依次存储前缀，而在从右到左的遍历中每个位置乘对应的后缀。

### 链表

**[206\. 反转链表](https://leetcode.cn/problems/reverse-linked-list/)**

首先定义一个cur指针，指向头结点，再定义一个pre指针，初始化为null。

然后就要开始反转了，首先要把 cur->next 节点用tmp指针保存一下，也就是保存一下这个节点。

为什么要保存一下这个节点呢，因为接下来要改变 cur->next 的指向了，将cur->next 指向pre ，此时已经反转了第一个节点了。

接下来，就是循环走如下代码逻辑了，继续移动pre和cur指针。

最后，cur 指针已经指向了null，循环结束，链表也反转完毕了。 此时我们return pre指针就可以了，pre指针就指向了新的头结点。

![206](/posts/leetcode/206.gif)

**[234\. 回文链表](https://leetcode.cn/problems/palindrome-linked-list/)**

若使用O(1)空间复杂度解决问题，需要将链表的后半部分翻转：使用快慢指针找到链表中间节点以及尾节点，反转后将前后两部分进行比较，比较后还原链表。

参考代码如下：

```c++
class Solution {
public:
    bool isPalindrome(ListNode* head) {
        if (head == nullptr) {
            return true;
        }

        // 找到前半部分链表的尾节点并反转后半部分链表
        ListNode* firstHalfEnd = endOfFirstHalf(head);
        ListNode* secondHalfStart = reverseList(firstHalfEnd->next);

        // 判断是否回文
        ListNode* p1 = head;
        ListNode* p2 = secondHalfStart;
        bool result = true;
        while (result && p2 != nullptr) {
            if (p1->val != p2->val) {
                result = false;
            }
            p1 = p1->next;
            p2 = p2->next;
        }        

        // 还原链表并返回结果
        firstHalfEnd->next = reverseList(secondHalfStart);
        return result;
    }

    ListNode* reverseList(ListNode* head) {
        ListNode* prev = nullptr;
        ListNode* curr = head;
        while (curr != nullptr) {
            ListNode* nextTemp = curr->next;
            curr->next = prev;
            prev = curr;
            curr = nextTemp;
        }
        return prev;
    }

    ListNode* endOfFirstHalf(ListNode* head) {
        ListNode* fast = head;
        ListNode* slow = head;
        while (fast->next != nullptr && fast->next->next != nullptr) {
            fast = fast->next->next;
            slow = slow->next;
        }
        return slow;
    }
};
```

**[141\. 环形链表](https://leetcode.cn/problems/linked-list-cycle/)**

使用**快慢指针法**，若存在环则快慢指针一定会相遇。

代码：

```c++
class Solution {
public:
    bool hasCycle(ListNode *head) {
        ListNode* fast = head;
        ListNode* slow = head;
        while(fast && fast->next){
            fast = fast->next->next;
            slow = slow->next;
            if(slow == fast) return true;
        }
        return false;
    }
};
```

**[142\. 环形链表 II](https://leetcode.cn/problems/linked-list-cycle-ii/)**

在快慢指针的基础上进行推导计算：

![142](/posts/leetcode/142.png)

相遇时： slow指针走过的节点数为: `x + y`， fast指针走过的节点数：`x + y + n (y + z)`，n为fast指针在环内走了n圈才遇到slow指针， （y+z）为 一圈内节点的个数A。

因为fast指针是一步走两个节点，slow指针一步走一个节点， 所以 fast指针走过的节点数 = slow指针走过的节点数 \* 2：

```none
(x + y) * 2 = x + y + n (y + z)
```

两边消掉一个（x+y）: `x + y = n (y + z)`

因为要找环形的入口，那么要求的是x，因为x表示 头结点到 环形入口节点的的距离。

所以要求x ，将x单独放在左面：`x = n (y + z) - y` ,

再从n(y+z)中提出一个 （y+z）来，整理公式之后为如下公式：`x = (n - 1) (y + z) + z` 注意这里n一定是大于等于1的，因为 fast指针至少要多走一圈才能相遇slow指针。

这意味着分别从头节点和相遇节点出发一个指针，他们相遇的位置就是入口节点。

**[2\. 两数相加](https://leetcode.cn/problems/add-two-numbers/)**

这道题成功做出来了，注意new的使用，在终点时链表要指向NULL。

**[19\. 删除链表的倒数第 N 个结点](https://leetcode.cn/problems/remove-nth-node-from-end-of-list/)**

注意单独判断删除节点是头节点（即l == n）的情况。

**[24\. 两两交换链表中的节点](https://leetcode.cn/problems/swap-nodes-in-pairs/)**

添加一个虚拟头节点，可简化分类情况。

**[148\. 排序链表](https://leetcode.cn/problems/sort-list/)**

要求：在 `O(n log n)` 时间复杂度和常数级空间复杂度下，对链表进行排序

针对链表排序，使用归并排序的做法。用快慢指针法找到链表的中点并对链表进行递归的划分，并同样采用递归的方法对子链表排序后进行合并，最终得到完整排序的链表。

代码如下所示：

```c++
class Solution {
public:
    ListNode* sortList(ListNode* head) {
        if(!head || head->next == NULL) return head;
        ListNode* fast = head,*slow = head,*mid = head;
        while(fast && fast->next){
            mid = slow;
            slow = slow -> next;
            fast = fast -> next-> next;
        }
        mid -> next = NULL;
        return merge(sortList(head),sortList(slow));
    }
    ListNode* merge(ListNode* list1, ListNode* list2){
        if(!list1) return list2;
        if(!list2) return list1;
        if(list1->val < list2->val){
            list1 -> next = merge(list1->next,list2);
            return list1;
        }else{
            list2 -> next = merge(list1,list2->next);
            return list2;
        }
    }
};
```

**[146\. LRU 缓存](https://leetcode.cn/problems/lru-cache/)**

使用哈希表和双向链表来实现LRU缓存，每次更新的节点都放在链表头部，最久没用的节点放在链表尾部。并添加一个空的头节点和尾节点用于标志。

代码如下：

```c++
class Node{
public:
    int value;
    int key;
    Node* prev;
    Node* next;
    Node(int key,int val): key(key),value(val), prev(nullptr), next(nullptr){}
};

class LRUCache {
private:
    unordered_map<int, Node*> cache;
    int capacity;
    int size;
    Node* dummy;
    Node* tail;
public:
    LRUCache(int capacity) : capacity(capacity) , size(0){
        dummy = new Node(0,0);
        tail = new Node(0,0);
        dummy -> next = tail;
        tail -> prev = dummy;
    }
    void remove(Node *x){
        x->prev->next = x->next;
        x->next->prev = x->prev;
    }
    void addnode(Node *x){
        x->prev = dummy;
        x->next = dummy->next;
        dummy->next = x;
        x->next->prev = x;
    }
    int get(int key) {
        auto it = cache.find(key);
        if(it == cache.end()){
            return -1;
        }
        Node* tmp = it->second;
        remove(tmp);
        addnode(tmp);
        return tmp -> value;
    }    
    void put(int key, int value) {
        auto it = cache.find(key);
        if(it != cache.end()){
            Node* tmp = it->second;
            tmp -> key = key;
            tmp -> value = value;
            remove(tmp);
            addnode(tmp);
        }else{
            Node* tmp = new Node(key,value);
            cache[key] = tmp;
            addnode(tmp);
            size++;
            if(size > capacity){
                cache.erase(tail->prev->key);
                remove(tail->prev);
                size--;
            }
        }      
    }
};
```

### 二叉树

**[104\. 二叉树的最大深度](https://leetcode.cn/problems/maximum-depth-of-binary-tree/)**

DFS深度优先搜索：递归，每层深度都是1+左右子树最大深度。

**[101\. 对称二叉树](https://leetcode.cn/problems/symmetric-tree/)**

每次分别比较里侧和外侧的节点，使用递归：

![101](/posts/leetcode/101.png)

1.  确定递归函数的参数和返回值

因为我们要比较的是根节点的两个子树是否是相互翻转的，进而判断这个树是不是对称树，所以要比较的是两个树，参数自然也是左子树节点和右子树节点。

返回值自然是bool类型。

代码如下：

```text
bool compare(TreeNode* left, TreeNode* right)
```

1.  确定终止条件

要比较两个节点数值相不相同，首先要把两个节点为空的情况弄清楚！否则后面比较数值的时候就会操作空指针了。

节点为空的情况有：（**注意我们比较的其实不是左孩子和右孩子，所以如下我称之为左节点右节点**）

-   左节点为空，右节点不为空，不对称，return false
-   左不为空，右为空，不对称 return false
-   左右都为空，对称，返回true

此时已经排除掉了节点为空的情况，那么剩下的就是左右节点不为空：

-   左右都不为空，比较节点数值，不相同就return false

此时左右节点不为空，且数值也不相同的情况我们也处理了。

代码如下：

```cpp
if (left == NULL && right != NULL) return false;
else if (left != NULL && right == NULL) return false;
else if (left == NULL && right == NULL) return true;
else if (left->val != right->val) return false; // 注意这里我没有使用else
```

注意上面最后一种情况，我没有使用else，而是else if， 因为我们把以上情况都排除之后，剩下的就是 左右节点都不为空，且数值相同的情况。

1.  确定单层递归的逻辑

此时才进入单层递归的逻辑，单层递归的逻辑就是处理 左右节点都不为空，且数值相同的情况。

-   比较二叉树外侧是否对称：传入的是左节点的左孩子，右节点的右孩子。
-   比较内侧是否对称，传入左节点的右孩子，右节点的左孩子。
-   如果左右都对称就返回true ，有一侧不对称就返回false 。

代码如下：

```cpp
bool outside = compare(left->left, right->right);   // 左子树：左、 右子树：右
bool inside = compare(left->right, right->left);    // 左子树：右、 右子树：左
bool isSame = outside && inside;                    // 左子树：中、 右子树：中（逻辑处理）
return isSame;
```

如上代码中，我们可以看出使用的遍历方式，左子树左右中，右子树右左中，所以我把这个遍历顺序也称之为“后序遍历”（尽管不是严格的后序遍历）。

**[102\. 二叉树的层序遍历](https://leetcode.cn/problems/binary-tree-level-order-traversal/)**

采用递归的方式。借助队列实现每一层的先入先出，能够保证每一个res\[depth\]都是左节点先进。

代码：

```c++
class Solution {
public:
    void makeorder(TreeNode* cur,vector<vector<int>> &res,int depth){
        if(cur == NULL) return;
        if(res.size() <= depth) res.push_back(vector<int>());
        res[depth].push_back(cur->val);
        makeorder(cur->left,res,depth+1);
        makeorder(cur->right,res,depth+1);
    }
    vector<vector<int>> levelOrder(TreeNode* root) {
        vector<vector<int>> res;
        int depth = 0;
        makeorder(root,res,depth);
        return res;
    }
};
```

**[98\. 验证二叉搜索树](https://leetcode.cn/problems/validate-binary-search-tree/)**

把二叉树中序遍历的结果保存在数组中，二叉搜索树的中序遍历应该是升序的，因此对数组元素进行判断，如果存在前一元素大等于后一元素就说明不是二叉搜索树。

**[230\. 二叉搜索树中第K小的元素](https://leetcode.cn/problems/kth-smallest-element-in-a-bst/)**

进阶：如果二叉搜索树经常被修改（插入/删除操作）并且你需要频繁地查找第 `k` 小的值，你将如何优化算法？

我们可以记录下以每个结点为根结点的子树的结点数，并在查找第 k 小的值时，使用如下方法搜索：

令 node 等于根结点，开始搜索。

对当前结点 node 进行如下操作：

如果 node 的左子树的结点数 left 小于 k-1，则第 k 小的元素一定在 node 的右子树中，令 node 等于其的右子结点，k 等于 k−left−1，并继续搜索；  
如果 node 的左子树的结点数 left 等于 k-1，则第 k 小的元素即为 node ，结束搜索并返回 node 即可；  
如果 node 的左子树的结点数 left 大于 k-1，则第 k 小的元素一定在 node 的左子树中，令 node 等于其左子结点，并继续搜索。  
在实现中，我们既可以将以每个结点为根结点的子树的结点数存储在结点中，也可以将其记录在哈希表中。

**[114\. 二叉树展开为链表](https://leetcode.cn/problems/flatten-binary-tree-to-linked-list/)**

**进阶**：你可以使用原地算法（`O(1)` 额外空间）展开这棵树吗？寻找前驱节点

注意到前序遍历访问各节点的顺序是根节点、左子树、右子树。如果一个节点的左子节点为空，则该节点不需要进行展开操作。如果一个节点的左子节点不为空，则该节点的左子树中的最后一个节点被访问之后，该节点的右子节点被访问。该节点的左子树中最后一个被访问的节点是左子树中的最右边的节点，也是该节点的前驱节点。因此，问题转化成寻找当前节点的前驱节点。

具体做法是，对于当前节点，如果其左子节点不为空，则在其左子树中找到最右边的节点，作为前驱节点，将当前节点的右子节点赋给前驱节点的右子节点，然后将当前节点的左子节点赋给当前节点的右子节点，并将当前节点的左子节点设为空。对当前节点处理结束后，继续处理链表中的下一个节点，直到所有节点都处理结束。

代码：

```cpp
class Solution {
public:
    void flatten(TreeNode* root) {
        TreeNode* cur = root;
        while (cur) {
            if (cur->left) {
                TreeNode* next = cur->left;
                TreeNode* tmp = next;
                while (tmp->right) {
                    tmp = tmp->right;
                }
                tmp->right = cur->right;
                cur->right = next;
                cur->left = NULL;
            }
            cur = cur->right;
        }
    }
};
```

**[105\. 从前序与中序遍历序列构造二叉树](https://leetcode.cn/problems/construct-binary-tree-from-preorder-and-inorder-traversal/)**

前序遍历和中序遍历的数组互相切割。

对于任意一颗树而言，前序遍历的形式总是

**\[ 根节点, \[左子树的前序遍历结果\], \[右子树的前序遍历结果\] \]**  
即根节点总是前序遍历中的第一个节点。而中序遍历的形式总是

**\[ \[左子树的中序遍历结果\], 根节点, \[右子树的中序遍历结果\] \]**  
只要我们在中序遍历中定位到根节点，那么我们就可以分别知道左子树和右子树中的节点数目。由于**同一颗子树的前序遍历和中序遍历的长度显然是相同的**，因此我们就可以对应到前序遍历的结果中，对上述形式中的所有左右括号进行定位。

这样以来，我们就知道了左子树的前序遍历和中序遍历结果，以及右子树的前序遍历和中序遍历结果，我们就可以递归地对构造出左子树和右子树，再将这两颗子树接到根节点的左右位置。

代码：

```cpp
class Solution {
public:
    TreeNode* traversal(vector<int>& preorder, vector<int>& inorder, int preleft, int preright, int inleft, int inright){
        if(preleft > preright) return NULL;
        TreeNode* root = new TreeNode();
        root->val = preorder[preleft];

        int mid = inleft;
        while(inorder[mid] != root->val){
            mid++;
        }
        int inleftleft = inleft;
        int inleftright = mid - 1;
        int inrightleft = mid + 1;
        int inrightright = inright;
        int preleftleft = preleft+1;
        int preleftright = preleft + 1 + inleftright - inleftleft;
        int prerightleft = preleftright + 1;
        int prerightright = preright;

        root->left = traversal(preorder,inorder,preleftleft,preleftright,inleftleft,inleftright);
        root->right = traversal(preorder,inorder,prerightleft,prerightright,inrightleft,inrightright);
        return root;
    }
    TreeNode* buildTree(vector<int>& preorder, vector<int>& inorder) {
        if(preorder.size() == 0 || inorder.size() == 0) return NULL;
        return traversal(preorder,inorder,0,preorder.size()-1,0,inorder.size()-1);
    }
};
```

**[236\. 二叉树的最近公共祖先](https://leetcode.cn/problems/lowest-common-ancestor-of-a-binary-tree/)**

采用后序遍历加递归，实现自底向上的搜索，能够保证查询到的父节点是最近的。

每一层只返回找到p或q的子树根节点，未找到的节点返回NULL，这样使得最终返回的那个节点就是p和q的最近公共祖先。

代码：

```cpp
class Solution {
public:
    TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {
        if(root == p || root == q || root == NULL) return root;
        TreeNode* left = lowestCommonAncestor(root->left,p,q);
        TreeNode* right = lowestCommonAncestor(root->right,p,q);
        if(left && right) return root;
        else if(left && !right) return left;
        else if(!left && right) return right;
        else return NULL;
    }
};
```

### 哈希表

**[49\. 字母异位词分组](https://leetcode.cn/problems/group-anagrams/)**

字符串可以通过sort进行排序，这样字母异位词排序后的结果是相同的。可以将排序前的字符串push\_back到同一个键值的哈希表中。

*需要熟悉哈希表和字符串的各种用法*

代码：

```cpp
class Solution {
public:
    vector<vector<string>> groupAnagrams(vector<string>& strs) {
        unordered_map <string, vector<string>> map;
        for(auto iter = strs.begin(); iter != strs.end(); iter++){
            string simp = *iter;
            sort(simp.begin(),simp.end());
            map[simp].push_back(*iter);
        }
        vector<vector<string>> res;
        for(auto iter = map.begin(); iter != map.end(); iter++){
            res.push_back(iter->second);
        }
        return res;
    }
};
```

#### 易错：[128\. 最长连续序列](https://leetcode.cn/problems/longest-consecutive-sequence/)

这道题挣扎了很久，一直存在运行超时的测试用例。在编写代码时需要注意遍历时如果该元素不是头部直接continue，减少运行时间。

代码：

```cpp
class Solution {
public:
    int longestConsecutive(vector<int>& nums) {
        unordered_map <int,int> map;
        for(int i : nums){
            map[i] = 1;
        }
        int maxl = 0;
        for(int i : nums){
            if(map[i-1]) continue;
            int cur = 1;
            while(map[++i]) cur++;
            maxl = max(cur,maxl);
        }
        return maxl;
    }
};
```

### 双指针

**[11\. 盛最多水的容器](https://leetcode.cn/problems/container-with-most-water/)**

如果只是使用简单的双层循环无法通过时间复杂度的要求，因此考虑使用左右两侧的双指针。类似于木桶的短板效应，每次移动较短的那个指针值，并在移动后进行计算，与已有的最大值进行比较。

代码：

```cpp
class Solution {
public:
    int maxArea(vector<int>& height) {
        int max = 0;
        int i = 0;
        int j = height.size() - 1; 
        while(i < height.size() && j > i ){
            if(height[i] <= height[j]){
                int cur = (j-i)*height[i];
                i++;
                if(cur > max) max = cur;
                continue;
            }else if(height[i] > height[j]){
                int cur = (j-i)*height[j];
                j--;
                if(cur > max) max = cur;
                continue;
            }
        }
        return max;
    }
};
```

### 滑动窗口

#### 易错：[438\. 找到字符串中所有字母异位词](https://leetcode.cn/problems/find-all-anagrams-in-a-string/)

如果在遍历的过程中进行sort排序后比较字符串，会由于时间复杂度过大而导致运行超时。因此需要采用哈希表来对p和s的字串的字母进行存储和比较，并利用左右双指针来减小时间复杂度。分别记录子串长度和有效位数目，当子串长度超出时移动left，当有效位数目等于p的长度时返回left。

代码：

```cpp
class Solution {
public:
    vector<int> findAnagrams(string s, string p) {
        if(p.length() > s.length()) return vector<int>();
        vector<int> res;
        int hashs[26] = {0};
        int hashp[26] = {0};
        for(int i = 0; i < p.length(); i++) hashp[p[i] - 'a']++;
        int left = 0;
        int right = 0;
        int cnt = 0;
        while(right < s.length()){
            hashs[s[right] - 'a']++;
            if(hashs[s[right] - 'a'] <= hashp[s[right]-'a']){
                cnt++;
                //cout << cnt << hashs[s[right] - 'a'] << endl;
            }
            if(right - left > p.length() - 1){
                if(hashs[s[left] - 'a'] <= hashp[s[left] - 'a']) cnt--;
                hashs[s[left] - 'a']--;
                left++;
            }
            if(cnt == p.length()){
                res.push_back(left);
            }
            right++;
        }
        return res;
    }
};
```

### 矩阵

**[54\. 螺旋矩阵](https://leetcode.cn/problems/spiral-matrix/)**

从外到内每一层进行模拟。注意判断终止条件：当某一层左大等于右或上大等于下时终止模拟。

**[240\. 搜索二维矩阵 II](https://leetcode.cn/problems/search-a-2d-matrix-ii/)**

贪心算法：从左下角或者右上角节点开始搜索。

```cpp
class Solution {
public:
    bool searchMatrix(vector<vector<int>>& matrix, int target) {
        int m = matrix.size();
        int n = matrix[0].size();
        int i = 0; 
        int j = n - 1;
        while(i < m && j >= 0){
            if(matrix[i][j] == target) return true;
            if(matrix[i][j] > target) j--;
            else i++;
        }
        return false;
    }
};
```

### 图论

**[994\. 腐烂的橘子](https://leetcode.cn/problems/rotting-oranges/)**

每次遍历时搜索未腐烂的橘子并判断是否周围有腐烂的橘子，进行中间状态标记。结束每次遍历后检查是否有标记为中间状态的橘子，如果有将橘子改为腐烂，且意味着时间+1后继续遍历。直到某个时间没有新的腐烂橘子出现停止遍历。最后检查是否还有未腐烂的橘子。

**[207\. 课程表](https://leetcode.cn/problems/course-schedule/)**

使用BFS：

我们考虑拓扑排序中最前面的节点，该节点一定不会有任何入边，也就是它没有任何的先修课程要求。当我们将一个节点加入答案中后，我们就可以移除它的所有出边，代表着它的相邻节点少了一门先修课程的要求。如果某个相邻节点变成了「没有任何入边的节点」，那么就代表着这门课可以开始学习了。按照这样的流程，我们不断地将没有入边的节点加入答案，直到答案中包含所有的节点（得到了一种拓扑排序）或者不存在没有入边的节点（图中包含环）。

上面的想法类似于广度优先搜索，因此我们可以将广度优先搜索的流程与拓扑排序的求解联系起来。

我们使用一个队列来进行广度优先搜索。初始时，所有入度为 0 的节点都被放入队列中，它们就是可以作为拓扑排序最前面的节点，并且它们之间的相对顺序是无关紧要的。

在广度优先搜索的每一步中，我们取出队首的节点 u：

我们将 u放入答案中；

我们移除 u的所有出边，也就是将 u的所有相邻节点的入度减少 1。如果某个相邻节点 v 的入度变为 0，那么我们就将 v 放入队列中。

在广度优先搜索的过程结束后。如果答案中包含了这 n 个节点，那么我们就找到了一种拓扑排序，否则说明图中存在环，也就不存在拓扑排序了。

**[208\. 实现 Trie (前缀树)](https://leetcode.cn/problems/implement-trie-prefix-tree/)**

Trie，又称前缀树或字典树，是一棵有根树，其每个节点包含以下字段：

指向子节点的指针数组 child。对于本题而言，数组长度为 26，即小写英文字母的数量。此时 children\[0\]对应小写字母 a，children\[1\] 对应小写字母 b，…，children\[25\] 对应小写字母 z。  
布尔字段 isEnd，表示该节点是否为字符串的结尾。

*此外还要注意this指针的使用 this指针指向成员变量*

**插入字符串**

我们从字典树的根开始，插入字符串。对于当前字符对应的子节点，有两种情况：

子节点存在。沿着指针移动到子节点，继续处理下一个字符。  
子节点不存在。创建一个新的子节点，记录在 children数组的对应位置上，然后沿着指针移动到子节点，继续搜索下一个字符。  
重复以上步骤，直到处理字符串的最后一个字符，然后将当前节点标记为字符串的结尾。

**查找前缀**

我们从字典树的根开始，查找前缀。对于当前字符对应的子节点，有两种情况：

子节点存在。沿着指针移动到子节点，继续搜索下一个字符。  
子节点不存在。说明字典树中不包含该前缀，返回空指针。  
重复以上步骤，直到返回空指针或搜索完前缀的最后一个字符。

若搜索到了前缀的末尾，就说明字典树中存在该前缀。此外，若前缀末尾对应节点的 isEnd 为真，则说明字典树中存在该字符串。

代码：

```cpp
class Trie {
private:
    vector<Trie*> child;
    bool isend;
public:
    Trie() : child(26,nullptr), isend(false) {}
    
    void insert(string word) {
        Trie* tmp = this;
        for(char ch : word){
            if(tmp->child[ch-'a'] == nullptr) tmp->child[ch-'a'] = new Trie();
            tmp = tmp->child[ch-'a'];
        }
        tmp -> isend = true;
    }
    
    bool search(string word) {
        Trie* tmp = this;
        for(char ch : word){
            if(tmp->child[ch-'a'] == nullptr) return false;
            tmp = tmp->child[ch-'a'];
        }
        return tmp->isend;
    }
    
    bool startsWith(string prefix) {
        Trie* tmp = this;
        for(char ch : prefix){
            if(tmp->child[ch-'a'] == nullptr) return false;
            tmp = tmp->child[ch-'a'];
        }
        return true;
    }
};
```

### 回溯

**[46\. 全排列](https://leetcode.cn/problems/permutations/)**

代码：

```cpp
class Solution {
public:
    vector<vector<int>> res;
    vector<int> path;
    void backtracking(vector<int>& nums,vector<bool>& visit){
        if(path.size() == nums.size()){
            res.push_back(path);
            return;
        }
        for(int i = 0; i < nums.size(); i++){
            if(visit[i]) continue;
            visit[i] = true;
            path.push_back(nums[i]);
            backtracking(nums, visit);
            path.pop_back();
            visit[i] = false;
        }
    }
    vector<vector<int>> permute(vector<int>& nums) {
        vector<bool> visit(nums.size(),false);
        backtracking(nums, visit);
        return res;
    }
};
```

回溯函数遍历过程伪代码如下：

![46](/posts/leetcode/46.png)

```text
for (选择：本层集合中元素（树中节点孩子的数量就是集合的大小）) {
    处理节点;
    backtracking(路径，选择列表); // 递归
    回溯，撤销处理结果
}
```

for循环就是遍历集合区间，可以理解一个节点有多少个孩子，这个for循环就执行多少次。

backtracking这里自己调用自己，实现递归。

可以看出**for循环可以理解是横向遍历，backtracking（递归）就是纵向遍历**，这样就把这棵树全遍历完了，一般来说，搜索叶子节点就是找的其中一个结果了。

分析完过程，回溯算法模板框架如下：

```text
void backtracking(参数) {
    if (终止条件) {
        存放结果;
        return;
    }

    for (选择：本层集合中元素（树中节点孩子的数量就是集合的大小）) {
        处理节点;
        backtracking(路径，选择列表); // 递归
        回溯，撤销处理结果
    }
}
```

**[78\. 子集](https://leetcode.cn/problems/subsets/)**

回溯算法模板框架如下：

```text
void backtracking(参数) {
    if (终止条件) {
        存放结果;
        return;
    }

    for (选择：本层集合中元素（树中节点孩子的数量就是集合的大小）) {
        处理节点;
        backtracking(路径，选择列表); // 递归
        回溯，撤销处理结果
    }
}
```

此题终止条件是遍历的起始原宿到达向量尾部，意味着没有元素可取。每次backtrack都把当前记录的tmp串存入结果中，处理节点即为在tmp串中加入一个新的节点，而撤销处理则是删除这个新加入的节点。

代码如下：

```cpp
class Solution {
public:
    vector<vector<int>> res;
    vector<int> tmp;
    void backtrack(vector<int>& nums, int start){
        res.push_back(tmp);
        if(nums.size() == start){
            return;
        }
        for(int i = start; i < nums.size(); i++){
            tmp.push_back(nums[i]);
            backtrack(nums, i+1);
            tmp.pop_back();
        }
    }
    vector<vector<int>> subsets(vector<int>& nums) {
        backtrack(nums,0);
        return res;
    }
};
```

**[39\. 组合总和](https://leetcode.cn/problems/combination-sum/)**

注意选取同样数字的不同顺序是一种情况，而不是多种情况。因此需要在backtrack回溯函数的参数中增加一个index，确保每次都遍历index之后的元素，防止出现重复的现象。

### 二分查找

**[34\. 在排序数组中查找元素的第一个和最后一个位置](https://leetcode.cn/problems/find-first-and-last-position-of-element-in-sorted-array/)**

使用两次二分查找，一次找开始元素一次找结束元素，在找到与target相等的元素后分别对right = mid-1 和left = mid+1继续搜索，以找到最靠近两边的元素。

### 栈

**[155\. 最小栈](https://leetcode.cn/problems/min-stack/)**

官方题解是用栈来模拟栈。

**[394\. 字符串解码](https://leetcode.cn/problems/decode-string/)**

读取数字时记录数值大小；在读取左括号时，用栈来记录一对pair值（需要重复的次数和开始重复的字符串下标），将数值重设为0；读取字母时将字母计入字符串中；在读到右括号时进行字符串的重复输出，用substr函数确定重复输出的子串，子串输出完毕后pop掉这个括号对应的信息。

代码如下：

```cpp
class Solution {
public:
    string decodeString(string s) {
        stack<pair<int,int>> st;
        string res;
        int cnt = 0;
        for(char ch : s){
            if(isdigit(ch)){
                cnt = 10*cnt + (ch - '0');
            }else if(ch == '['){
                st.push({cnt,res.length()});
                cnt = 0;
            }else if(isalpha(ch)){
                res += ch;
            }else if(ch == ']'){
                int n = st.top().first;
                int m = res.length();
                //cout << n << res << res.length() << endl;
                for(int i = 0; i < n - 1; i++){
                    res += res.substr(st.top().second, m - st.top().second);
                }
                //cout << res << endl;
                st.pop();
            }
        }
        return res;
    }
};
```

**[739\. 每日温度](https://leetcode.cn/problems/daily-temperatures/)**

使用栈进行存储，从头到尾只遍历一次，将元素压入栈，当遇到比栈顶大的元素时，进行循环，把栈中比当前元素小的元素全部输出。

```cpp
class Solution {
public:
    vector<int> dailyTemperatures(vector<int>& temperatures) {
        int n = temperatures.size();
        vector<int> answer(n,0);
        stack<int> st;
        for(int i = 0; i < n; i++){
            while(!st.empty() && temperatures[st.top()] < temperatures[i]){
                int tmp = st.top();
                answer[tmp] = i - tmp;
                st.pop();
            }
            st.push(i);
        }
        return answer;
    }
};
```

### 贪心

**[763\. 划分字母区间](https://leetcode.cn/problems/partition-labels/)**

首先记录每个字母最后出现的下标，然后进行遍历，每读到一个元素比较当前元素最后出现的位置是否比已经历的元素的最后位置更靠后，对最后位置进行更新。当读到元素和当前最后位置end相等，说明这一部分字母之后不会出现，返回字符串长度，更新起始位置start继续遍历直到整个字符串读完。

```cpp
class Solution {
public:
    vector<int> partitionLabels(string s) {
        vector<int> res;
        int visited[26] = {0};
        for(int i = 0; i < s.length(); i++){
            visited[s[i] - 'a'] = i; 
        }
        int start = 0,end = 0;
        for(int i = 0; i < s.length(); i++){
            end = max(end, visited[s[i] - 'a']);
            if(i == end){
                res.push_back(end - start + 1);
                start = end+1;
            }
        }
        return res;
    }
};
```

### 动态规划

**[198\. 打家劫舍](https://leetcode.cn/problems/house-robber/)**

打家劫舍是dp解决的经典问题，接下来我们来动规五部曲分析如下：

1.  确定dp数组（dp table）以及下标的含义

<strong>dp[i]：考虑下标i（包括i）以内的房屋，最多可以偷窃的金额为dp[i]</strong>。

2.  确定递推公式

决定dp\[i\]的因素就是第i房间偷还是不偷。

**如果偷第i房间，那么dp\[i\] = dp\[i - 2\] + nums\[i\] ，即：第i-1房一定是不考虑的，找出 下标i-2（包括i-2）以内的房屋，最多可以偷窃的金额为dp\[i-2\] 加上第i房间偷到的钱。**

**如果不偷第i房间，那么dp\[i\] = dp\[i - 1\]，即考 虑i-1房，（注意这里是考虑，并不是一定要偷i-1房，这是很多同学容易混淆的点）**

然后dp\[i\]取最大值，即**dp\[i\] = max(dp\[i - 2\] + nums\[i\], dp\[i - 1\]);**

3.  dp数组如何初始化

从递推公式dp\[i\] = max(dp\[i - 2\] + nums\[i\], dp\[i - 1\]);可以看出，递推公式的基础就是dp\[0\] 和 dp\[1\]

从dp\[i\]的定义上来讲，dp\[0\] 一定是 nums\[0\]，dp\[1\]就是nums\[0\]和nums\[1\]的最大值即：dp\[1\] = max(nums\[0\], nums\[1\]);

4.  确定遍历顺序

dp\[i\] 是根据dp\[i - 2\] 和 dp\[i - 1\] 推导出来的，那么一定是从前到后遍历！

5.  举例推导dp数组

```cpp
class Solution {
public:
    int rob(vector<int>& nums) {
        int n = nums.size();
        vector<int> dp(n);
        if(n == 1) return nums[0];
        dp[0] = nums[0];
        dp[1] = max(nums[0],nums[1]);
        for(int i = 2; i < n; i++){
            dp[i] = max(dp[i-2]+nums[i], dp[i-1]);
        }   
        return dp[n-1];
    }
};
```

**[279\. 完全平方数](https://leetcode.cn/problems/perfect-squares/)**

动规五部曲分析如下：

1.  确定dp数组（dp table）以及下标的含义

**dp\[j\]：和为j的完全平方数的最少数量为dp\[j\]**

2.  确定递推公式

dp\[j\] 可以由dp\[j - i \* i\]推出， dp\[j - i \* i\] + 1 便可以凑成dp\[j\]。

此时我们要选择最小的dp\[j\]，所以递推公式：dp\[j\] = min(dp\[j - i \* i\] + 1, dp\[j\]);

3.  dp数组如何初始化

dp\[0\]表示 和为0的完全平方数的最小数量，那么dp\[0\]一定是0。

有同学问题，那0 \* 0 也算是一种啊，为啥dp\[0\] 就是 0呢？

看题目描述，找到若干个完全平方数（比如 1, 4, 9, 16, …），题目描述中可没说要从0开始，dp\[0\]=0完全是为了递推公式。

非0下标的dp\[j\]应该是多少呢？

从递归公式dp\[j\] = min(dp\[j - i \* i\] + 1, dp\[j\]);中可以看出每次dp\[j\]都要选最小的，**所以非0下标的dp\[j\]一定要初始为最大值，这样dp\[j\]在递推的时候才不会被初始值覆盖**。

4.  确定遍历顺序

我们知道这是完全背包，

如果求组合数就是外层for循环遍历物品，内层for遍历背包。

如果求排列数就是外层for遍历背包，内层for循环遍历物品。

在[动态规划：322. 零钱兑换 (opens new window)](https://programmercarl.com/0322.%E9%9B%B6%E9%92%B1%E5%85%91%E6%8D%A2.html)中我们就深入探讨了这个问题，本题也是一样的，是求最小数！

**所以本题外层for遍历背包，内层for遍历物品，还是外层for遍历物品，内层for遍历背包，都是可以的！**

我这里先给出外层遍历背包，内层遍历物品的代码：

```cpp
vector<int> dp(n + 1, INT_MAX);
dp[0] = 0;
for (int i = 0; i <= n; i++) { // 遍历背包
    for (int j = 1; j * j <= i; j++) { // 遍历物品
        dp[i] = min(dp[i - j * j] + 1, dp[i]);
    }
}
```

5.  举例推导dp数组

已输入n为5例，dp状态图如下：

![279](/posts/leetcode/279.jpg)

dp\[0\] = 0 dp\[1\] = min(dp\[0\] + 1) = 1 dp\[2\] = min(dp\[1\] + 1) = 2 dp\[3\] = min(dp\[2\] + 1) = 3 dp\[4\] = min(dp\[3\] + 1, dp\[0\] + 1) = 1 dp\[5\] = min(dp\[4\] + 1, dp\[1\] + 1) = 2

最后的dp\[n\]为最终结果。

**[139\. 单词拆分](https://leetcode.cn/problems/word-break/)**

递推公式：如果确定dp\[j\] 是true，且 \[j, i\] 这个区间的子串出现在字典里，那么dp\[i\]一定是true。（j < i ）。

所以递推公式是 if(\[j, i\] 这个区间的子串出现在字典里 && dp\[j\]是true) 那么 dp\[i\] = true。

遍历顺序：先遍历背包再遍历元素，保证元素的前后顺序

代码：

```cpp
class Solution {
public:
    bool wordBreak(string s, vector<string>& wordDict) {
        int n = s.size();
        vector<bool> dp(n+1);
        dp[0] = true;
        for(int i = 1; i <= n; i++){
            for(int j = 0; j < i; j++){
                string tmp = s.substr(j,i - j);
                if(find(wordDict.begin(),wordDict.end(),tmp) != wordDict.end() && dp[j]) dp[i] = true;
            }
        }
        return dp[n];
    }
};
```

**[152\. 乘积最大子数组](https://leetcode.cn/problems/maximum-product-subarray/)**

注意出现前面乘积是最小负数，当前元素是负数，两者相乘之后成为最大正数的情况，因此每次也需要记录最小值以防这种情况出现。

```cpp
class Solution {
public:
    int maxProduct(vector<int>& nums) {
        int n = nums.size();
        int dpmax = nums[0];
        int dpmin = nums[0];
        int res = nums[0];
        for(int i = 1; i < n; i++){
            int max1 = dpmax;
            int min1 = dpmin;
            dpmax = max(max1 * nums[i],max(nums[i], min1 * nums[i]));
            dpmin = min(min1 * nums[i],min(nums[i], max1 * nums[i]));
            res = max(dpmax,res);
        }
        return res;
    }
};
```

### 技巧

**[169\. 多数元素](https://leetcode.cn/problems/majority-element/)**

**摩尔投票法：**

首先假定队首元素就是众数，记录元素值和元素出现次数，出现与假定众数相同的元素时cnt++，反之cnt–，当cnt == 0时重新选择众数元素。（此时无论如何，仍能保证正确的众数元素在后续队伍中仍为众数）。因此只需重复进行以上过程，并返回最后一次选择的众数元素即可。

**[75\. 颜色分类](https://leetcode.cn/problems/sort-colors/)**

一次循环内即存储了012的数目同时进行了序列值的改变！伟大无需多言。注意在每次读取0、1时要分别将1、2，2的元素位置后移以保证序列顺序的正确。

代码：

```cpp
class Solution {
public:
    void sortColors(vector<int>& nums) {
        int num0 = 0, num1 = 0, num2 = 0;
        for(int i = 0; i < nums.size(); i++){
            if(nums[i] == 0){
                nums[num2++] = 2;
                nums[num1++] = 1;
                nums[num0++] = 0;
            }else if(nums[i] == 1){
                nums[num2++] = 2;
                nums[num1++] = 1;
            }else{
                nums[num2++] = 2;
            }
        }
    }
};
```
