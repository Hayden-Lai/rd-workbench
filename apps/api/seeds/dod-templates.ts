/**
 * DoD 模板种子数据。
 * A 类 5 个模板 + C 类 12 个模板，共 17 个。
 * 纯数据常量，无副作用。
 */
export interface DodTemplateSeed {
  workTypeCode: string;
  name: string;
  deliverables: string[];
  criteria: string[];
  evidenceReq: string[];
  isDefault: boolean;
}

export const dodTemplates: DodTemplateSeed[] = [
  // ===== A 类：研发任务 =====
  {
    workTypeCode: 'A_L',
    name: '大型研发任务 DoD',
    deliverables: ['需求规格说明书', '总体设计方案', '详细设计文档', '可运行系统', '测试报告', '上线部署记录'],
    criteria: ['需求覆盖率≥95%', '核心功能测试用例通过率 100%', '缺陷遗留数≤2 个且无严重缺陷', '代码评审通过'],
    evidenceReq: ['需求规格说明书链接', '设计文档链接', '测试报告链接', '代码评审记录', '上线截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'A_M',
    name: '中型研发任务 DoD',
    deliverables: ['需求说明', '设计方案', '可运行系统', '测试报告'],
    criteria: ['需求覆盖率≥90%', '核心功能测试用例通过率 100%', '缺陷遗留数≤3 个且无严重缺陷'],
    evidenceReq: ['需求说明链接', '设计文档链接', '测试报告链接', '演示截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'A_S',
    name: '小型研发任务 DoD',
    deliverables: ['需求说明', '可运行系统', '自测记录'],
    criteria: ['需求覆盖率≥85%', '核心功能测试用例通过率 100%', '缺陷遗留数≤5 个且无严重缺陷'],
    evidenceReq: ['需求说明链接', '自测记录链接', '演示截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'A_R',
    name: '研发支持任务 DoD',
    deliverables: ['支持记录', '问题解决报告', '知识沉淀文档'],
    criteria: ['支持工单解决率≥90%', '问题响应时长≤4 小时', '知识沉淀文档字数≥500'],
    evidenceReq: ['支持记录截图', '问题解决报告链接', '知识沉淀文档链接'],
    isDefault: true,
  },
  {
    workTypeCode: 'A_I',
    name: '内部改进任务 DoD',
    deliverables: ['改进方案', '实施记录', '效果评估报告'],
    criteria: ['改进目标达成率≥80%', '效果评估报告字数≥800', '改进前后对比数据完整'],
    evidenceReq: ['改进方案链接', '实施记录截图', '效果评估报告链接'],
    isDefault: true,
  },

  // ===== C 类：非研发任务 =====
  {
    workTypeCode: 'C_DOC',
    name: '技术文档 DoD',
    deliverables: ['技术文档'],
    criteria: ['文档字数≥2000', '结构完整含目录与示例', '通过文档评审'],
    evidenceReq: ['文档链接', '评审记录截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_TRAIN',
    name: '培训分享 DoD',
    deliverables: ['培训课件', '培训签到表', '培训反馈汇总'],
    criteria: ['培训时长≥1 小时', '参训人数≥5 人', '培训反馈平均分≥4 分（满分 5 分）'],
    evidenceReq: ['课件链接', '签到表截图', '反馈汇总截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_TOOL',
    name: '工具开发 DoD',
    deliverables: ['工具源码', '使用说明', '演示记录'],
    criteria: ['工具功能完整可用', '使用说明字数≥500', '至少 1 人实际使用并反馈'],
    evidenceReq: ['源码链接', '使用说明链接', '演示截图或录屏'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_PROCESS',
    name: '流程优化 DoD',
    deliverables: ['流程现状分析', '优化方案', '落地执行记录'],
    criteria: ['优化方案包含至少 3 项改进点', '流程效率提升≥10% 或周期缩短≥1 天', '方案已落地执行'],
    evidenceReq: ['现状分析链接', '优化方案链接', '执行记录截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_KNOWLEDGE',
    name: '知识沉淀 DoD',
    deliverables: ['知识文档'],
    criteria: ['文档字数≥1500', '内容原创且结构清晰', '通过知识库审核'],
    evidenceReq: ['文档链接', '审核通过截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_PATENT',
    name: '专利 DoD',
    deliverables: ['专利交底书', '受理通知书或申请回执'],
    criteria: ['交底书字数≥3000', '已提交专利局并取得受理号'],
    evidenceReq: ['交底书链接', '受理通知书截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_PAPER',
    name: '论文 DoD',
    deliverables: ['论文稿件', '投稿或录用证明'],
    criteria: ['论文字数≥4000', '已投稿或录用'],
    evidenceReq: ['论文链接', '投稿回执或录用通知截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_STANDARD',
    name: '标准制定 DoD',
    deliverables: ['标准草案', '评审记录', '发布或立项证明'],
    criteria: ['标准草案字数≥2000', '通过内部评审', '已立项或发布'],
    evidenceReq: ['草案链接', '评审记录截图', '立项或发布证明截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_OPENSOURCE',
    name: '开源贡献 DoD',
    deliverables: ['贡献代码或文档', '合并记录'],
    criteria: ['PR 或补丁已被合并', '贡献内容行数≥50 行或文档字数≥500'],
    evidenceReq: ['PR 链接', '合并记录截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_COMMUNITY',
    name: '社区互动 DoD',
    deliverables: ['互动记录', '问题解答汇总'],
    criteria: ['有效互动次数≥5 次', '解答问题数≥3 个'],
    evidenceReq: ['互动记录截图', '解答汇总链接'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_CONTENT',
    name: '内容创作 DoD',
    deliverables: ['原创内容'],
    criteria: ['内容字数≥1000 或视频时长≥3 分钟', '已公开发布', '阅读量或播放量≥100'],
    evidenceReq: ['内容链接', '发布截图', '数据统计截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_OTHER',
    name: '其他任务 DoD',
    deliverables: ['任务成果说明', '完成证明'],
    criteria: ['成果说明字数≥500', '完成证明真实有效'],
    evidenceReq: ['成果说明链接', '完成证明截图'],
    isDefault: true,
  },
];
