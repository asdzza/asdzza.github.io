(() => {
'use strict';
const opt = (key,name,options,value,hint) => ({key,name,options,value,hint});
const metric = (name,left,a,right,b,unit,formula) => ({name,left,a,right,b,unit,formula});
const step = (name,title,why,nodes,op,code,reference,cost,strip) =>
  ({name,title,why,nodes,op,code,source:reference[0],url:reference[1],cost,strip});
const strip = (label,cells,active,note) => ({label,cells,active,note});
const flat=['Faiss · IndexFlatIP 的度量与存储','https://github.com/facebookresearch/faiss/wiki/Faiss-indexes'];
const getting=['Faiss · add、search 与行号','https://github.com/facebookresearch/faiss/wiki/Getting-started'];
const rerank=['Sentence Transformers · 召回与重排','https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html'];
const latest=['DeepSeek-V4.1-Flash-1214 · 并行工具调用','https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214'];
const tools=['DeepSeek · Tool Calls 与配对规则','https://api-docs.deepseek.com/guides/tool_calls/'];
const thinking=['DeepSeek · 携带 tools 时的思考模式','https://api-docs.deepseek.com/guides/thinking_mode/'];
const rows=[[1,.9],[.95,.6],[.9,.55],[.8,.2],[.55,1],[.35,.1]];
const ids=rows.map((_,i)=>i), names=ids.map(i=>'D'+i);
const show=a=>a.map(i=>names[i]).join('、')||'空';
const fixed=x=>x.toFixed(2);
window.flows.rag={
  tag:'RAG · Faiss',title:'为什么最像答案的公告不能直接用？',
  sub:'小舟要判断学生本周六 18:30 能否进东馆。换一下过滤顺序，看正确通知在哪一步掉出了候选。',
  intro:'**检索增强生成（RAG）**先找材料，再请模型依据材料回答。这里只跟踪「找材料」这半程。公告、数值与排序规则全是教学数据。浏览器按 Faiss 的 IndexFlatIP 做精确内积排序，未加载向量模型或调用外部服务。矩阵形状为 [条数, 每条的数字个数]。代码是等价流程示意。',
  controls:[
    opt('k','最多取回 K 条',ids.map(i=>[i+1,String(i+1)]),2,'试试把 K 从 2 改成 1，再把问题写得具体一些。'),
    opt('focus','提问方式',[[0,'泛问 · 东馆周末安排'],[1,'明确 · 本周六东馆闭馆时间']],0,'提问改变检索向量，最终要判断的时刻不变。'),
    opt('early','在哪一步限定范围',[[0,'先取前 K，再过滤'],[1,'限定范围后再取前 K']],0,'两个流程都必须在可信服务内部先验权，不能泄露无权访问的内容。')
  ],
  refs:[flat,getting,rerank],
  build({k,focus,early}){
    const q=focus?[.2,.8]:[.8,.2], scores=rows.map(([x,y])=>x*q[0]+y*q[1]);
    const allowed=i=>i>=3, eligible=ids.filter(allowed);
    const best=pool=>[...pool].sort((a,b)=>scores[b]-scores[a]).slice(0,k);
    const after=best(ids).filter(allowed),before=best(eligible);
    const pool=early?eligible:ids, picked=best(pool), safe=picked.filter(allowed);
    const finalScore=i=>scores[i]+(i===4 ? 0.1 : 0);
    const ordered=[...safe].sort((a,b)=>finalScore(b)-finalScore(a));
    const found=ordered[0]===4, first=pool[0], p=pool.length;
    return {
      steps:[
        step('写向量','六条记录，各用两个数表示',
          '示例库里有 D0 员工专用说明、D1 已过期的时刻表、D2 西馆通知、D3 东馆咖啡厅菜单、D4 东馆本周六临时闭馆公告和 D5 东馆借伞指南。只有 D4 能回答问题。假设向量第一维偏重场馆话题，第二维偏重闭馆时间。真实嵌入的单个维度通常没这么直观。',
          [['公告编号','[6]','D0 至 D5'],['查询 q',`[1,2]`,q.join('，')],['公告矩阵 X','[6,2]','每行一个公告向量']],
          '分别编码',`X = [[1,.90],[.95,.60],[.90,.55],\n     [.80,.20],[.55,1],[.35,.10]]\nq = [[${q.join(', ')}]]`,getting,
          '向量按 float32 存储时，六行两列的数值占 6 × 2 × 4 = 48 字节。权限、原文、日期与行号映射另算。',
          strip('本题唯一有效证据',names,[4],'编号只用于追踪材料，排序后仍保留原始编号。')),
        step('定范围',early?'先用身份、日期与馆名缩小范围':'先在全库取前 K 名会有什么风险？',
          `服务端知道学生的权限和目标日期。D0 不可见，D1 已过期，D2 属于西馆。剩余 D3、D4、D5 有资格参加最后的排序。${early?'本次把三行取出，另存它们的原始编号。':'这里故意先让全部六行竞争候选名额。取回后仍要在可信服务内过滤，未验权的内容禁止发送给模型或用户。'}`,
          [['原矩阵','[6,2]'],['允许掩码','[6]','0 0 0 1 1 1'],['参加打分',`[${p},2]`,show(pool)]],
          early?'取允许行':'保留全库',`allow = [False, False, False, True, True, True]\nids = ${early?'where(allow)':'arange(6)'}\nindex = faiss.IndexFlatIP(2)\nindex.add(X[ids])`,getting,
          '过滤规则由应用提供。这里为讲清行号，示意对候选子集建索引。在线系统可按权限分区维护索引，不能假设每次重建都划算。',
          strip('高亮的是本轮参与打分的行',names,pool,early?'局部行号 0 对应原始文档 D3。':'未验权的内部打分在此仅作反例。')),
        step('排前 K',`计算 ${p} 个内积，最多取 ${k} 行`,
          `把查询和每一行对应的数字相乘再相加。例如 ${names[first]} 得分为 ${q[0]} × ${rows[first][0]} + ${q[1]} × ${rows[first][1]} = ${fixed(scores[first])}。IndexFlatIP 逐行比较，分数越大越靠前。这里没有长度归一化，所以它是内积，不能当作余弦相似度或置信度。`,
          [['查询','[1,2]'],['公告转置',`[2,${p}]`],['逻辑得分',`[1,${p}]`],['下标（分数同形）',`[1,${picked.length}]`,show(picked)]],
          '内积后排序',`D, I = index.search(q, min(${k}, index.ntotal))\noriginal_ids = ids[I[0]]`,flat,
          `本次按分数取回 ${show(picked)}。返回的下标属于刚才加进索引的行，必须经 ids 映射回原公告。${k>p?'可用行数少于 K，主动缩短返回列表。':''}`,
          strip('亮格为入选项，仍按文档编号排列',ids.map(i=>pool.includes(i)?fixed(scores[i]):'—'),picked,'从左往右是 D0 到 D5。短横线表示该行没参与打分。')),
        step('重排',safe.length?'只给通过核验的公告重新打分':'前 K 名过滤后，已经没有材料',
          `验权和时效检查后，候选为 ${show(safe)}。重排是对少量候选再用更细的规则比较。本例给标题同时含有目标日期和「闭馆」的材料加 0.10 分。只有 D4 满足。实际可以让模型把问题与每篇候选一起读，再打相关性分数。`,
          [['检索返回',`[${picked.length}]`],['可用候选',`[${safe.length}]`],['最终顺序',`[${ordered.length}]`,show(ordered)]],
          '复核与重排','safe = [i for i in original_ids if allow[i]]\nfinal = sort_desc(safe, score + title_bonus)',rerank,
          found?`D4 的 ${fixed(scores[4])} 分变成 ${fixed(finalScore(4))} 分，排到最前。重排能调整名次。`:'D4 未能进入重排。就算换更强的排序模型，这次也读不到它。',
          strip('按原编号查看通过核验后的得分',ids.map(i=>safe.includes(i)?fixed(finalScore(i)):'—'),ordered.slice(0,1),'亮格表示排名第一，仍需判断正文是否支持结论。')),
        step('交证据',found?'18:30 已闭馆，给出能核对的公告':'证据不足，先别承诺可以进馆',
          found?'D4 写明本周六东馆 18:00 临时闭馆。18:30 已超过闭馆时刻。小舟引用 D4，说明特殊安排只适用于这天。':'没有能证明本周六闭馆时间的现行公告。菜单和借伞指南不能支撑结论。试着扩大召回条数、调整查询或补充正确材料，权限条件仍然保留。',
          [['候选正文',`[${ordered.length}]`],['可引用证据',`[${Number(found)}]`,found?'D4':'无'],['答复状态','[1]',found?'引用并回答':'说明未知']],
          '检查依据','evidence = verify_date_place_and_hours(final)\nanswer = cite(evidence) if evidence else unknown()',rerank,
          `同题对照，先取前 K 再过滤${after.includes(4)?'找到了':'漏掉了'} D4，先过滤再取前 K ${before.includes(4)?'找到了':'也漏掉了'} D4。只有一道题，尚不能估计整个系统的召回率。`)
      ],
      metrics:[
        metric('打分乘加量','后过滤',12,'先过滤',6,'MAC','这里逐行做二维内积，每行 2 次乘加。全库 6 × 2，限定后 3 × 2。只计打分，未计权限判断、建索引和重排。'),
        metric('被范围外记录占用的名额','后过滤',k-after.length,'先过滤',0,'条',`先截断时，${k} 条里有 ${k-after.length} 条必须丢弃。先限定后不会浪费名额。允许范围只有 3 条，即使 K 更大，也最多交付 3 条。`)
      ],
      limit:'小数和标题奖励用于演算，没有假定检索框架能替应用授权。后过滤只在可信边界内比较。受限内容、内部候选分数和元数据都不能越权交付。正式评测还需分别检查漏召回、错误引用和越权暴露。',
      check:['先过滤以后，为什么 K = 1 仍可能答不出？','试试泛问。D3 得 0.68，D4 得 0.64。只能取一个时，咖啡厅菜单挤掉了正确公告。此时可增大 K 或把问题改写为闭馆时间。']
    };
  }
};

const sec=t=>(t/10).toFixed(1);
window.flows.tools={
  tag:'1214 · 工具调用', title:'工具一起查，为什么有时仍然得等？',
  sub:'跟着小舟追踪一批请求。改变先后约束和超时情况，看总等待时间、调用编号和最后能说的话怎样改变。',
  intro:'1214 模型卡把部分等待缩短归因于并行工具调用。以下按 DeepSeek **Chat Completions** 接口模拟，工具和耗时均为教学假设，只做只读查询。数组 [n] 表示 n 条消息、调用或状态记录。时钟只算工具执行及重试等待，忽略模型思考、网络传输和排队。伪码展示应用逻辑。',
  controls:[
    opt('gate','什么时候查西馆',[[0,'可以与东馆同时查'],[1,'确认东馆已满才查']],0,'步行工具查询两馆间的固定步行时间，和库存无关。'),
    opt('fault','东馆返回情况',[[0,'正常 · 已满'],[1,'首次超时，重试查到已满'],[2,'两次都超时']],0,'超时线 1.5 秒，退避等待 0.2 秒，最多再试一次。'),
    opt('parallel','同一批怎样执行',[[1,'独立调用并发'],[0,'逐个等待']],1,'一个助手回合可以提出多项工具调用，实际并发由应用安排。')
  ],
  refs:[latest,tools,thinking],
  build({gate,fault,parallel}){
    const unknown=fault===2, retry=fault!==0, east=retry?15+2+(unknown?15:12):12;
    const west=!gate||!unknown, calls=west?3:2, rounds=gate&&west?2:1;
    const serial=east+5+(west?8:0), concurrent=gate?east+(west?8:0):Math.max(east,8,5);
    const total=parallel?concurrent:serial, asks=gate?['E','R']:['E','W','R'];
    const ids=gate&&west?[...asks,'W']:asks;
    const ends={E:east,R:parallel?5:east+(gate?0:8)+5,W:gate?total:parallel?8:east+8};
    const arrivals=[...ids].sort((a,b)=>ends[a]-ends[b]);
    const summary=unknown?(west?'东馆未知，西馆有位':'东馆未知，西馆未查'):'东馆已满，西馆有位';
    const order=arr=>arr.join(' → '), actions=calls+Number(retry), allMsgs=1+rounds+calls+1;
    return {
      steps:[
        step('分批','谁可以立刻出发？',
          `用户只要求查座位和两馆间步行时间，预约前等确认。模型返回调用建议，应用核验身份、参数、工具名和权限后执行。用 E、W、R 缩写各次调用的唯一编号，分别查东馆、西馆、步行。${gate?'只有确认东馆已满后，才允许另起一轮查西馆。':'三项互不依赖，可在同一条助手消息里提出。'}`,
          [['用户消息','[1]'],['首条助手消息','[1]','包含 tool_calls'],['首批调用',`[${asks.length}]`,asks.join('、')]],
          '审查调用','calls = assistant.tool_calls\nfor call in calls:\n    check_permission_and_arguments(call)',tools,
          '模型给出调用建议，真正执行的是外部程序。一次询问可以提出多个调用，调用数量与模型对话轮数分开统计。',
          strip('亮格是第一批获准执行的任务',['E','W','R','预约'],gate?[0,2]:[0,1,2],'预约会改变真实状态，尚未获得授权。')),
        step('看超时','给东馆查询画出一条重试时间线',
          retry?`第一次等到 1.5 秒仍未得到结果，应用暂停 0.2 秒后再试一次。重试属于同一次逻辑查询 E。${unknown?'第二次仍超时，只能标记状态未知。':'第二次 1.2 秒后收到已满的结果。'}`:'东馆在 1.2 秒内返回已满，比 1.5 秒的超时线早 0.3 秒。无需发起第二次请求。',
          [['逻辑调用 E','[1]'],['实际尝试',`[${retry?2:1}]`],['最终状态 E','[1]',unknown?'超时 · 未知':'已满']],
          '限次重试','result = read_east(timeout=1.5)\nif result.timed_out:\n    sleep(0.2)\n    result = read_east(timeout=1.5)',tools,
          `本次东馆共等 ${retry?`1.5 + 0.2 + ${unknown?'1.5':'1.2'} = `:''}${sec(east)} 秒。重试策略来自本例的执行器。这里是只读请求，真要写入预约，超时后得先查是否已经提交。`,
          strip('执行器处理 E 的过程',['发起',retry?'超时':'已满','退避','重试',unknown?'未知':'已满'],retry?[0,1,2,3,4]:[0,1],'多次传输仍对应一个调用编号，最终回传一份结果。')),
        step('算等待',`${parallel?'并发执行':'顺序执行'}需 ${sec(total)} 秒`,
          `东馆共 ${sec(east)} 秒，步行查询耗时 0.5 秒，${west?'西馆耗时 0.8 秒。':'东馆状态未知，西馆按条件跳过。'}${parallel?(gate?'东馆和步行同批出发。东馆更慢，先等它。'+(west?'确认已满才启动西馆。':'没有后续获准任务。'):'三个调用同时出发，最后一个返回才可汇总。'):'同一批也逐个等待，所有已执行的工作耗时相加。'}这条决定结束时刻的最长依赖链叫关键路径。`,
          [['首批任务',`[${asks.length}]`],['下一批',`[${rounds-1}]`,rounds>1?'W':'无'],['实际完成顺序',`[${calls}]`,order(arrivals)]],
          '调度',`run = ${parallel?'gather_in_parallel':'wait_one_by_one'}\nresults = run(${asks.join(', ')})${gate?'\nif results[E] == FULL: run(W)':''}`,latest,
          `从 0 秒起，${arrivals.map(i=>i+' 在 '+sec(ends[i])+' 秒返回').join('，')}。${gate?'即使允许并发，也不能越过用户的先后要求。':'并发不会缩短某个工具自身的运行时间。'}`,
          strip('同一计划的完成次序',['发起',...arrivals,'合并'],arrivals.map((_,i)=>i+1),'按完成先后展示。时间在上方单列，每格宽度不代表时长。')),
        step('对编号','最先收到的结果，不一定排在第一条',
          `本次按 ${order(arrivals)} 收到结果，应用按各批原调用编号 ${order(ids)} 配对。每条带调用的助手消息后，紧跟该批每个编号各一条工具消息。${gate&&west?'第一批回传完整后才取得包含 W 的下一条助手消息。':''}即使超时，也需给对应编号附上明确的失败结果。`,
          [['调用编号',`[${calls}]`],['底层尝试',`[${actions}]`],['工具消息',`[${calls}]`,'每个 ID 仅一条']],
          '按 ID 配对','for call in assistant.tool_calls:\n    value = by_id[call.id]\n    append_tool(tool_call_id=call.id, content=encode(value))',tools,
          '每个助手回合按本批执行这段逻辑。错把步行工具的结果填给东馆会导致语义错位。接口能检查 ID 配对，业务内容仍需应用核验。'),
        step('交结果',summary,
          `步行工具返回两馆相距步行 12 分钟，查询本身只花 0.5 秒。${unknown?(gate?'小舟应说明尚不清楚东馆库存，因此没有继续查西馆。':'可以报告西馆有空位，不能说东馆已满。'):'可以向用户提出西馆方案。'}所有情况都必须等用户确认，不能宣称已经预约。`,
          [['用户与助手调用',`[${1+rounds}]`],['工具回传',`[${calls}]`],['含最终答复',`[${allMsgs}]`,'消息总数']],
          '保留消息','history += [assistant, *matched_tool_messages]\n# 所有批次完成后\nhistory.append(final_reply)',thinking,
          `忽略系统指令，共 1 条用户消息 + ${rounds} 条发起调用的助手消息 + ${calls} 条工具消息 + 1 条最终答复。按文档，在思考模式中若继续携带 tools，要完整保留先前助手消息中的 reasoning_content。`)
      ],
      metrics:[
        metric('同一任务的工具等待时间','串行',serial/10,'可并发时',concurrent/10,'秒',`串行用时 ${sec(east)} + 0.5${west?' + 0.8':''} = ${sec(serial)} 秒。\n并发用时 ${gate?`max(${sec(east)}, 0.5)${west?' + 0.8':''}`:`max(${sec(east)}, 0.8, 0.5)`} = ${sec(concurrent)} 秒。节省 ${sec(serial-concurrent)} 秒。`),
        metric('重试给外部服务增加的请求','逻辑调用',calls,'实际尝试',actions,'次',`本任务需要 ${calls} 个调用编号。执行器内部额外重试 ${Number(retry)} 次，底层共发送 ${actions} 次。并发本身不会减少这些请求。`)
      ],
      limit:'只比较相同条件下的调度方式。东馆连续超时且西馆受条件限制时，任务可能更早停止，信息也更少。服务评测还要统计成功率、重试成本、工具限流与模型往返时间。',
      check:['东馆两次超时且要求「东馆满了才查西馆」，应回传几条工具消息？','首批只有 E 和 R。东馆尝试两次仍对应一个 E，回传一条失败消息。步行 R 回传一条成功消息，共两条。条件尚未满足，不要编造西馆结果。']
    };
  }
};
})();
