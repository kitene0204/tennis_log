import { Match } from '../types';

export const INITIAL_MATCHES: Match[] = [
  {
    id: 'm1',
    date: '2023년 10월 12일',
    time: '18:30',
    format: 'doubles',
    myTeam: ['나 (김테니스)', '머레이'],
    opponents: ['스미스', '존슨'],
    surface: '잔디 코트',
    result: '승리',
    scoreString: '6-4, 3-6, 7-6',
    sets: [
      { me: 6, opp: 4 },
      { me: 3, opp: 6 },
      { me: 7, opp: 6 }
    ],
    stats: {
      aces: 12,
      winners: 24,
      unforcedErrors: 7,
      forcedErrors: 10
    },
    loggedBy: '김테니스',
    pmiJournal: {
      plus: '네트 앞에서의 더블 팀 호흡이 완벽했고, 2번째 서브의 성공률과 정밀도가 매우 높았습니다.',
      minus: '2세트 초반 리드 후 집중력이 다소 떨어져 게임을 내주는 흐름이 있었습니다.',
      improve: '2서브 리턴 시 더욱 공격적인 포지션을 유지하고 빠른 타이밍에 라이징 볼을 공략하기.',
      duration: '1시간 42분',
      date: '2023년 10월 12일',
      matchTitle: 'VS 스미스 / 존슨 • 전국 동호인 대회 준준결승'
    }
  },
  {
    id: 'm2',
    date: '2023년 10월 05일',
    time: '14:00',
    format: 'doubles',
    myTeam: ['나 (김테니스)', '로딕'],
    opponents: ['데이비스', '밀러'],
    surface: '클레이 코트',
    result: '패배',
    scoreString: '4-6, 5-7',
    sets: [
      { me: 4, opp: 6 },
      { me: 5, opp: 7 }
    ],
    stats: {
      aces: 6,
      winners: 14,
      unforcedErrors: 12,
      forcedErrors: 14
    },
    loggedBy: '알리스터 코치',
    pmiJournal: {
      plus: '높게 튀어 오르는 클레이 코트 바운스에 맞춰 베이스라인 디펜스를 잘 이어나갔음.',
      minus: '상대의 강력한 탑스핀 2서브 리턴 시 타점이 뒤로 밀리는 문제가 반복됨.',
      improve: '베이스라인 안쪽으로 한 걸음 들어가 빠르게 타점을 잡는 연습 필요.',
      duration: '1시간 25분',
      date: '2023년 10월 05일',
      matchTitle: 'VS 데이비스 / 밀러 • 클레이 마스터즈 2회전'
    }
  },
  {
    id: 'm3',
    date: '2023년 9월 28일',
    time: '10:00',
    format: 'singles',
    myTeam: ['나 (김테니스)'],
    opponents: ['윌슨'],
    surface: '하드 코트',
    result: '승리',
    scoreString: '6-2, 6-1',
    sets: [
      { me: 6, opp: 2 },
      { me: 6, opp: 1 }
    ],
    stats: {
      aces: 15,
      winners: 28,
      unforcedErrors: 4,
      forcedErrors: 5
    },
    loggedBy: '김테니스',
    pmiJournal: {
      plus: '상대 약점인 백핸드 코스를 코너 구석으로 정밀하게 공략한 서브 코스가 매우 효과적이었음.',
      minus: '랠리 조율 중 성급하게 드롭샷을 시도하다 네트에 걸린 경우가 2회 있었음.',
      improve: '깊숙한 크로스코트 랠리 상황에서 인내심을 갖고 안정적인 고도 유지하기.',
      duration: '58분',
      date: '2023년 9월 28일',
      matchTitle: 'VS 윌슨 (단식) • 가을 오픈 토너먼트 1회전'
    }
  },
  {
    id: 'm4',
    date: '2023년 9월 15일',
    time: '16:15',
    format: 'doubles',
    myTeam: ['나 (김테니스)', '머레이'],
    opponents: ['테일러', '브라운'],
    surface: '잔디 코트',
    result: '승리',
    scoreString: '7-5, 6-4',
    sets: [
      { me: 7, opp: 5 },
      { me: 6, opp: 4 }
    ],
    stats: {
      aces: 9,
      winners: 19,
      unforcedErrors: 8,
      forcedErrors: 9
    },
    loggedBy: '김테니스',
    pmiJournal: {
      plus: '1세트 5-5 찬스 상황에서 날카로운 리턴 위너로 브레이크를 성공시킴.',
      minus: '중앙 높은 로브 공 처리 시 파트너와의 콜사인 호흡 미스.',
      improve: '포칭 및 센터볼 처리 시 확실하게 목소리로 콜하기.',
      duration: '1시간 15분',
      date: '2023년 9월 15일',
      matchTitle: 'VS 테일러 / 브라운 • 클럽 초청전'
    }
  },
  {
    id: 'm5',
    date: '2023년 9월 14일',
    time: '18:30',
    format: 'doubles',
    myTeam: ['나 (김테니스)', '머레이'],
    opponents: ['페더러', '나달'],
    surface: '잔디 코트',
    result: '승리',
    scoreString: '6-4, 7-5',
    sets: [
      { me: 6, opp: 4 },
      { me: 7, opp: 5 }
    ],
    stats: {
      aces: 18,
      winners: 32,
      unforcedErrors: 6,
      forcedErrors: 8
    },
    loggedBy: '김테니스',
    pmiJournal: {
      plus: '뛰어난 코트 커버리지와 정밀한 백핸드 슬라이스 컨트롤.',
      minus: '2세트 1서브 성공률 저하 (42%).',
      improve: '상대 짧은 공 발생 시 네트로 빠르게 전환하는 발리 전진 스텝 강화.',
      duration: '1시간 38분',
      date: '2023년 9월 14일',
      matchTitle: 'VS 페더러 & 나달 • 이벤트 빅매치'
    }
  },
  {
    id: 'm6',
    date: '2023년 9월 08일',
    time: '09:00',
    format: 'singles',
    myTeam: ['나 (김테니스)'],
    opponents: ['조코비치'],
    surface: '하드 코트',
    result: '패배',
    scoreString: '3-6, 4-6',
    sets: [
      { me: 3, opp: 6 },
      { me: 4, opp: 6 }
    ],
    stats: {
      aces: 11,
      winners: 21,
      unforcedErrors: 11,
      forcedErrors: 15
    },
    loggedBy: '알리스터 코치',
    pmiJournal: {
      plus: '30-40 위기 상황에서도 흔들리지 않는 강한 멘탈과 집중력.',
      minus: '포핸드 테이크백 준비가 늦어져 타점이 뒤로 밀려 발생한 강제 에러.',
      improve: '임팩트 직전까지 잔발 풋워크 템포를 유지하는 훈련.',
      duration: '1시간 48분',
      date: '2023년 9월 08일',
      matchTitle: 'VS 조코비치 • 하드코트 챔피언십 준결승'
    }
  }
];

