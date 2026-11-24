import type { Lang, Role } from './types'

export interface DiagnosisOption {
  ko: string
  en: string
  weights: Partial<Record<Role, number>>
}

export interface DiagnosisQuestion {
  id: string
  ko: string
  en: string
  options: DiagnosisOption[]
}

export const QUESTIONS: DiagnosisQuestion[] = [
  {
    id: 'q1',
    ko: '새 프로젝트를 받은 첫 한 시간, 손이 먼저 가는 곳은?',
    en: 'First hour on a new project: where do your hands go?',
    options: [
      { ko: '빈 화면에 아이디어를 열 개쯤 적어 본다', en: 'A blank page, and ten ideas scribbled down', weights: { prototyper: 3, builder: 1 } },
      { ko: '일단 돌아가는 화면 하나를 만든다', en: 'One screen that actually runs', weights: { builder: 3, prototyper: 1 } },
      { ko: '기존 화면과 코드에서 뺄 것부터 찾는다', en: 'What to remove from the existing screens and code', weights: { sweeper: 3, maintainer: 1 } },
      { ko: '사용자가 어디서 멈추는지 먼저 묻는다', en: 'Asking users where they get stuck', weights: { grower: 3, prototyper: 1 } },
      { ko: '이게 죽으면 누가 볼지부터 확인한다', en: 'Who gets paged if this falls over', weights: { maintainer: 3, sweeper: 1 } },
    ],
  },
  {
    id: 'q2',
    ko: '회의에서 내가 자주 꺼내는 말은?',
    en: 'What do you tend to say in a meeting?',
    options: [
      { ko: '"이거 말고 이런 방향은 어때요?"', en: '"What if we went this way instead?"', weights: { prototyper: 3, grower: 1 } },
      { ko: '"오늘 안에 돌아가는 걸로 만들 수 있어요."', en: '"I can have it running today."', weights: { builder: 3, sweeper: 1 } },
      { ko: '"이 기능, 빼도 될 것 같아요."', en: '"We can probably cut this feature."', weights: { sweeper: 3, maintainer: 1 } },
      { ko: '"최근에 써 본 사람이 몇 명이죠?"', en: '"How many people used it last week?"', weights: { grower: 3, prototyper: 1 } },
      { ko: '"이거 새벽에 죽으면 누가 보죠?"', en: '"Who is awake if this dies at 3am?"', weights: { maintainer: 3, builder: 1 } },
    ],
  },
  {
    id: 'q3',
    ko: '하루가 통째로 비었다. 가장 끌리는 일은?',
    en: 'A whole day opens up. What pulls you first?',
    options: [
      { ko: '밀린 아이디어를 정리하고 새로 그려 본다', en: 'Sort the backlog of ideas and sketch new ones', weights: { prototyper: 3 } },
      { ko: '만들어 두고 못 올린 것을 배포한다', en: 'Ship the thing that has been sitting finished', weights: { builder: 3 } },
      { ko: '안 쓰는 코드와 문서를 지운다', en: 'Delete code and docs nobody uses', weights: { sweeper: 3 } },
      { ko: '지표를 뜯어보고 실험 하나를 돌린다', en: 'Read the numbers and run one experiment', weights: { grower: 3 } },
      { ko: '로그와 알람, 대응 절차를 점검한다', en: 'Check logs, alerts and the runbook', weights: { maintainer: 3 } },
    ],
  },
  {
    id: 'q4',
    ko: '출시 하루 전, 가장 신경 쓰이는 것은?',
    en: 'The day before launch, what worries you most?',
    options: [
      { ko: '이게 정말 재미있는가', en: 'Whether it is actually fun', weights: { prototyper: 3, grower: 1 } },
      { ko: '핵심 흐름이 끝까지 도는가', en: 'Whether the core flow runs end to end', weights: { builder: 3 } },
      { ko: '설명이 너무 많지 않은가', en: 'Whether there is too much explaining', weights: { sweeper: 3 } },
      { ko: '첫 사용자가 다음 행동을 아는가', en: 'Whether a first-time user knows what is next', weights: { grower: 3 } },
      { ko: '새벽에 알람이 울리면 내가 가는가', en: 'Whether the 3am page lands on you', weights: { maintainer: 3, builder: 1 } },
    ],
  },
  {
    id: 'q5',
    ko: '동료가 "여기서 막혔어요"라고 말한다. 내가 하는 일은?',
    en: 'A teammate says they are stuck. What do you do?',
    options: [
      { ko: '다른 접근 세 가지를 바로 던진다', en: 'Throw out three other approaches', weights: { prototyper: 3 } },
      { ko: '같이 앉아서 일단 돌아가게 만든다', en: 'Sit down and make it run, together', weights: { builder: 3, maintainer: 1 } },
      { ko: '문제를 절반으로 줄일 방법을 찾는다', en: 'Find a way to cut the problem in half', weights: { sweeper: 3 } },
      { ko: '실제 사용 사례를 다시 확인한다', en: 'Go back to what users actually do', weights: { grower: 3 } },
      { ko: '다음에 재발하지 않게 구조를 고친다', en: 'Fix the structure so it cannot happen again', weights: { maintainer: 3, sweeper: 1 } },
    ],
  },
  {
    id: 'q6',
    ko: '내 작업물을 한 문장으로 소개한다면?',
    en: 'Describe your work in one sentence.',
    options: [
      { ko: '많고, 대부분은 실험이다', en: 'Lots of it, mostly experiments', weights: { prototyper: 3 } },
      { ko: '빠르고, 일단 돌아간다', en: 'Fast, and it runs', weights: { builder: 3 } },
      { ko: '적고, 군더더기가 없다', en: 'Small, with nothing extra', weights: { sweeper: 3 } },
      { ko: '계속 바뀌고, 조금씩 나아진다', en: 'Always changing, slowly better', weights: { grower: 3 } },
      { ko: '조용하고, 잘 죽지 않는다', en: 'Quiet, and it does not fall over', weights: { maintainer: 3 } },
    ],
  },
  {
    id: 'q7',
    ko: '요즘 가장 큰 성취감을 느낀 순간은?',
    en: 'What gave you the most satisfaction lately?',
    options: [
      { ko: '아무도 생각 못 한 아이디어가 나왔을 때', en: 'An idea nobody else had', weights: { prototyper: 3, builder: 1 } },
      { ko: '오늘 만든 것을 오늘 썼을 때', en: 'Using today what you made today', weights: { builder: 3, prototyper: 1 } },
      { ko: '지우고 나서 훨씬 좋아졌을 때', en: 'Deleting something and it got better', weights: { sweeper: 3, grower: 1 } },
      { ko: '숫자가 조금 올라갔을 때', en: 'A number moved up a little', weights: { grower: 3, maintainer: 1 } },
      { ko: '아무 일도 일어나지 않아 조용했을 때', en: 'Nothing happened, quietly', weights: { maintainer: 3, sweeper: 1 } },
    ],
  },
]

export interface RoleProfile {
  name: string
  en: string
  headline: string
  headlineEn: string
  strength: string
  strengthEn: string
  caution: string
  cautionEn: string
  partner: Role
  partnerWhy: string
  partnerWhyEn: string
  mission: string
  missionEn: string
  tags: string[]
  tagsEn: string[]
}

export const ROLE_RESULT: Record<Role, RoleProfile> = {
  prototyper: {
    name: '프로토타이퍼',
    en: 'Prototyper',
    headline: '답을 고르기 전에 질문을 늘리는 사람',
    headlineEn: 'You multiply questions before picking an answer',
    strength: '막힌 초반을 아이디어로 뚫고, 아무도 요청하지 않은 가능성을 먼저 본다.',
    strengthEn: 'You break early deadlocks and see possibilities nobody asked for.',
    caution: '벌여 놓은 실험을 접고 정리해 줄 사람이 옆에 있어야 끝난다.',
    cautionEn: 'Someone has to be beside you to close the experiments you open.',
    partner: 'builder',
    partnerWhy: '빌더가 오늘 안에 돌아가는 형태로 바꿔 주면 아이디어가 실험이 된다.',
    partnerWhyEn: 'A builder turns your sketch into something running today.',
    mission: '이번 주에 아무도 요청하지 않은 아이디어 세 개를 한 장에 적고, 그중 하나만 30분 안에 종이 프로토타입으로 만들어 보세요.',
    missionEn: 'Write three ideas nobody asked for on one page this week, then turn one into a paper prototype in thirty minutes.',
    tags: ['실험', '발산', '빠른 질문'],
    tagsEn: ['experiment', 'diverge', 'quick questions'],
  },
  builder: {
    name: '빌더',
    en: 'Builder',
    headline: '말이 끝나기 전에 돌아가는 것을 만드는 사람',
    headlineEn: 'You make it run before the sentence ends',
    strength: '아이디어를 오늘 쓸 수 있는 형태로 바꾸고, 애매함을 작동하는 것으로 정리한다.',
    strengthEn: 'You turn ideas into something usable today and resolve ambiguity by building.',
    caution: '빠르게 쌓은 구조는 나중에 무거워진다. 덜어내는 시간을 미루지 말 것.',
    cautionEn: 'What you stack quickly gets heavy. Do not postpone the cutting.',
    partner: 'sweeper',
    partnerWhy: '스위퍼가 군더더기를 걷어 내면 빌더의 속도가 오래간다.',
    partnerWhyEn: 'A sweeper keeps your speed from turning into weight.',
    mission: '오늘 안에 끝나는 가장 작은 기능 하나를 골라, 배포까지 해 보세요.',
    missionEn: 'Pick the smallest feature you can finish today and take it all the way to a deploy.',
    tags: ['출시', '속도', '구현'],
    tagsEn: ['ship', 'speed', 'build'],
  },
  sweeper: {
    name: '스위퍼',
    en: 'Sweeper',
    headline: '더하기보다 덜어내서 선명하게 만드는 사람',
    headlineEn: 'You make it clear by taking away',
    strength: '복잡한 화면과 코드에서 본질을 남기고, 유지할 것을 줄여 팀의 속도를 되찾는다.',
    strengthEn: 'You keep the essence and give the team its speed back.',
    caution: '덜어내는 일은 눈에 덜 띈다. 지운 이유를 한 줄 남겨 두면 설득이 쉬워진다.',
    cautionEn: 'Removal is invisible. Leave one line about why you cut it.',
    partner: 'grower',
    partnerWhy: '그로어가 비운 자리에 실제로 쓰는 기능을 채운다.',
    partnerWhyEn: 'A grower fills the space you cleared with what people use.',
    mission: '지금 화면 하나를 골라 요소를 30% 지워 보세요. 지운 것이 설명이라면 성공입니다.',
    missionEn: 'Take one screen and remove thirty percent of it. If what you removed was explanation, you won.',
    tags: ['정리', '삭제', '선명함'],
    tagsEn: ['edit', 'remove', 'clarity'],
  },
  grower: {
    name: '그로어',
    en: 'Grower',
    headline: '쓰는 사람을 보며 제품을 조금씩 키우는 사람',
    headlineEn: 'You grow the product around the people using it',
    strength: '출시 뒤의 신호를 읽고, 한 번에 하나씩 고쳐 실제로 찾는 제품으로 만든다.',
    strengthEn: 'You read post-launch signals and fix one thing at a time until people come back.',
    caution: '모든 신호를 따라가면 제품이 흔들린다. 이번 주의 질문 하나를 정해 둘 것.',
    cautionEn: 'Chasing every signal shakes the product. Keep one question for the week.',
    partner: 'maintainer',
    partnerWhy: '메인테이너가 받쳐 주면 성장 실험이 서비스를 망치지 않는다.',
    partnerWhyEn: 'A maintainer lets your growth experiments run without breaking the service.',
    mission: '이번 주 사용자 세 명에게 "어디서 멈췄나요"만 물어보고, 한 곳을 고치세요.',
    missionEn: 'Ask three users this week only where they stopped, then fix one of those places.',
    tags: ['지표', '인터뷰', '반복'],
    tagsEn: ['metrics', 'interviews', 'iterate'],
  },
  maintainer: {
    name: '메인테이너',
    en: 'Maintainer',
    headline: '커진 것을 조용히 지키는 사람',
    headlineEn: 'You keep what grew from falling over',
    strength: '장애가 나기 전에 알아채고, 누가 없어도 돌아가는 절차를 남긴다.',
    strengthEn: 'You notice before it breaks and leave procedures that work without you.',
    caution: '조용함은 성과로 잘 보이지 않는다. 지킨 것을 짧게 기록해 둘 것.',
    cautionEn: 'Quiet work is invisible. Write down what you kept alive.',
    partner: 'prototyper',
    partnerWhy: '안전장치가 있으면 프로토타이퍼의 실험이 두려움 없이 커진다.',
    partnerWhyEn: 'With your guardrails, a prototyper can experiment without fear.',
    mission: '가장 무서운 장애 하나를 골라, 새벽 3시에 혼자 고칠 수 있는지 15분 점검해 보세요.',
    missionEn: 'Pick your scariest failure and spend fifteen minutes checking you could fix it alone at 3am.',
    tags: ['안정성', '감시', '런북'],
    tagsEn: ['reliability', 'watch', 'runbook'],
  },
}

export function scoreDiagnosis(answers: Record<string, number>): Record<Role, number> {
  const scores: Record<Role, number> = {
    prototyper: 0,
    builder: 0,
    sweeper: 0,
    grower: 0,
    maintainer: 0,
  }
  for (const q of QUESTIONS) {
    const pick = answers[q.id]
    if (pick == null) continue
    const option = q.options[pick]
    if (!option) continue
    for (const [role, points] of Object.entries(option.weights)) {
      scores[role as Role] += points ?? 0
    }
  }
  return scores
}

export function toPercentages(scores: Record<Role, number>): Record<Role, number> {
  const total = Object.values(scores).reduce((a, b) => a + b, 0)
  const base: Record<Role, number> = {
    prototyper: 0,
    builder: 0,
    sweeper: 0,
    grower: 0,
    maintainer: 0,
  }
  if (!total) return base
  const exact = Object.entries(scores).map(([role, value]) => ({ role: role as Role, value: (value / total) * 100 }))
  const floored = exact.map((e) => ({ ...e, pct: Math.floor(e.value), rest: e.value - Math.floor(e.value) }))
  let left = 100 - floored.reduce((sum, e) => sum + e.pct, 0)
  floored.sort((a, b) => b.rest - a.rest)
  for (const entry of floored) {
    if (left <= 0) break
    entry.pct += 1
    left -= 1
  }
  for (const entry of floored) base[entry.role] = entry.pct
  return base
}

export function topRole(scores: Record<Role, number>): Role {
  const order: Role[] = ['builder', 'grower', 'prototyper', 'sweeper', 'maintainer']
  let best: Role = 'builder'
  let bestScore = -1
  for (const role of order) {
    if (scores[role] > bestScore) {
      best = role
      bestScore = scores[role]
    }
  }
  return best
}

export function resultCopy(role: Role, lang: Lang) {
  const r = ROLE_RESULT[role]
  return {
    name: lang === 'ko' ? r.name : r.en,
    headline: lang === 'ko' ? r.headline : r.headlineEn,
    strength: lang === 'ko' ? r.strength : r.strengthEn,
    caution: lang === 'ko' ? r.caution : r.cautionEn,
    partnerWhy: lang === 'ko' ? r.partnerWhy : r.partnerWhyEn,
    mission: lang === 'ko' ? r.mission : r.missionEn,
    tags: lang === 'ko' ? r.tags : r.tagsEn,
  }
}
