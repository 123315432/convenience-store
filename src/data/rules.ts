export interface RuleRow {
  id: number
  company: string
  handwritten: string
  conflict: 'direct' | 'partial' | 'unique'
}

export const RULE_ROWS: RuleRow[] = [
  {
    id: 1,
    company: '晚上10点后锁上后门，任何情况下不要打开',
    handwritten: '后门在凌晨1点到3点之间必须保持打开',
    conflict: 'direct',
  },
  {
    id: 2,
    company: '如果有人问“今天几号”，告诉他们真实日期',
    handwritten: '如果有人问“今天几号”，告诉他们昨天的日期',
    conflict: 'direct',
  },
  {
    id: 3,
    company: '遇到穿红色衣服的顾客，正常服务即可',
    handwritten: '穿红色衣服的“顾客”不要直视，假装看不见',
    conflict: 'direct',
  },
  {
    id: 4,
    company: '凌晨2点准时盘点货架，缺货及时补充',
    handwritten: '凌晨2点不要去货架，待在收银台',
    conflict: 'partial',
  },
  {
    id: 5,
    company: '如果听到储藏室有声音，进去检查',
    handwritten: '储藏室的声音——绝对不要进去',
    conflict: 'direct',
  },
  {
    id: 6,
    company: '保持店内所有灯光常亮',
    handwritten: '凌晨3点关掉第三排货架的灯',
    conflict: 'partial',
  },
  {
    id: 7,
    company: '不要和同一个顾客交谈超过3分钟',
    handwritten: '有个老人会每晚来买烟，他说什么都要答应',
    conflict: 'unique',
  },
  {
    id: 8,
    company: '天亮前不要离开收银台区域',
    handwritten: '如果有人叫你的名字，不要回应，那不是人在叫你',
    conflict: 'unique',
  },
]
