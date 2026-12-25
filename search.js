// 원문 조각 검색: 한글 두 글자 단위 + 낱말 단위 BM25, 행정 용어 동의어 확장
(function (root) {
  const SYN = [
    [/밥|식사|점심|저녁|도시락|식비|식대|피자|치킨|먹/, '식대비 식대 식비 회의비'],
    [/간식|커피|음료|빵|과자|다과/, '다과비 다과'],
    [/강사비|강사료|특강료|강의료|초청 ?강사|외부 ?강사|강연|특강/, '특강비 강의비 강사료 지급기준'],
    [/교수|교내 ?강사|내부 ?강사|겸임/, '내부강사 교원 부교수 조교수'],
    [/자문|컨설팅|심사위원|평가위원|전문가/, '전문가활용(컨설팅)비 자문비 평가·자문비'],
    [/노트북|컴퓨터|피시|\bpc\b|모니터|태블릿|프린터|장비|비품|기자재|키오스크|카메라/i, '기자재 구입 기자재 활용계획서 견적서'],
    [/출장|기름|유류|자가용|주유|톨비|통행료|ktx/i, '여비 출장 유류대 통행료'],
    [/숙소|호텔|숙박/, '숙박비 여비'],
    [/버스|차량|렌트|대절/, '교통비 차량 임차비 임차료'],
    [/상금|부상|시상|수상/, '시상금 지원비 우수학생 선발'],
    [/상품권|기프티콘|쿠폰|선물|경품|참여율|참가율/, '상품권 선물구입비 참여 대가성 지출 기프티콘'],
    [/플래카드|현수막|배너|포스터|리플/, '현수막 홍보 인쇄물 인쇄비'],
    [/한글 ?(프로그램|과컴퓨터)|오피스|엑셀|소프트웨어|구독|챗지피티|gpt|클로드|\bai\b|라이[선센]스/i, '소프트웨어 라이센스 구독 계정 사업기간 초과'],
    [/견적/, '견적서'],
    [/계약|입찰|수의|업체 ?선정/, '수의계약 입찰 계약서'],
    [/이월|남은 ?(돈|예산|사업비|금액)|잔액|내년으로/, '사업비 이월 승인 재이월 반납'],
    [/카드/, '법인카드 불출 반납'],
    [/며칠|언제까지|기한|마감/, '이내 제출 이내 처리 반납 3일 2일 예산 청구서'],
    [/청구서/, '예산 청구서 원인행위 3일 이내'],
    [/결재|전결|승인/, '결재권 총장 승인 전결'],
    [/성범죄|범죄 ?경력/, '성범죄 경력조회'],
    [/토익|어학|영어|외국어/, '외국어시험 응시료 어학연수'],
    [/자격증|응시|컴활|시험/, '자격증 응시료 자격취득'],
    [/주말|휴일|토요일|일요일|공휴일/, '휴일 주말 토 일 사업단장 승인 법인카드 휴일 사용 승인 신청서'],
    [/술|주류|맥주|주점|회식/, '주류 유흥음식점 주점 회의비 불인정'],
    [/예산 ?변경|전용|비목.{0,6}(변경|바꾸|옮기)|항목.{0,6}(변경|바꾸|옮기)|예산을? ?옮/, '비목 간 변경 비목 내 변경 대학혁신운영위원회 심의'],
    [/초과 ?근무|야근|시간외|추가 ?근무/, '추가근무수당 추가근무계획서'],
    [/원천징수|세금|8\.8|3\.3|소득세/, '기타소득 8.8% 강의확인서'],
    [/교안|자료집|\bppt\b|피피티|파워포인트|원고|강의 ?자료/i, '원고료 원고비 강의교안 자료집 파워포인트'],
    [/물건.{0,6}(못|늦)|못 ?받|2월 ?말|3월에/, '사업종료 후 20일 이내 지출원인행위 거래행위 납품 검수 완료'],
    [/납품|검수/, '검수조서 납품확인서'],
    [/서류|증빙|첨부|뭐 ?내|제출/, '구비서류 증빙자료 첨부서류'],
    [/라벨|스티커|qr/i, '관리번호 자산관리라벨 스티커 표기'],
    [/보험/, '여행자보험 보험가입 4대 보험'],
    [/홍보|기념품|굿즈/, '사업홍보비 기념품 홍보비'],
    [/리모델링|공사|인테리어|에어컨|책상/, '교육·연구 환경개선비 환경개선'],
    [/멘토|튜터/, '멘토링(튜터링)비 학생 멘토'],
    [/책|도서|교재/, '도서 구입비 교재개발'],
    [/실습 ?재료|재료비|식재료/, '실험실습 재료비'],
    [/인센티브|성과급|수당/, '성과급 사업관리운영수당 인센티브'],
    [/봉사/, '봉사활동 지원비'],
    [/몇 ?부/, '견적서 1부 2부 3부'],
    [/순서|절차|어떻게 ?진행|처음부터/, '집행절차 진행 절차'],
    [/양식|서식|몇 ?호/, '서식 목록'],
    [/온라인|인강|이러닝/, '온라인 콘텐츠 외부기관'],
    [/위탁|외주|용역|맡기/, '외부용역 위탁 외부 교육기관'],
    [/해외|국외|연수/, '해외 연수 국제화 교직원 교육연수비'],
    [/사무용품|문구|용지|토너|볼펜/, '사무용품 일반수용비'],
    [/전기|수도|난방|공과금/, '공과금 수도료 전기료'],
    [/중복|다른 ?사업|타 ?사업|라이즈|rise/i, '타 사업 중복 집행 RISE'],
    [/정산|보고서 ?제출/, '사업비 정산 사용실적 보고'],
    [/유학생/, '유학생 정원 외 계약학과 장학금'],
    [/보관|보존|몇 ?년/, '증빙서류 보존 보관 5년'],
    [/워크숍|워크샵|세미나|포럼|성과공유/, '행사비 워크숍 교원 연수회 직원 워크숍 교직원 교육연수비'],
    [/중복|다른 ?(재정)?지원/, '타 사업 중복 집행 불가'],
    [/동아리/, '동아리 활동비 선지급 정산서']
  ];
  const TOGETHER = [
    ['J-39', 'J-42', 'G-3pga', 'G-4-09'],            // 원고료
    ['J-45', 'G-4-06', 'G-2h'],                       // 학생 멘토비
    ['J-50', 'J-31', 'J-16', 'G-3pgb', 'G-4-07'],     // 학생 개인에게 주는 지원금
    ['J-51', 'J-17', 'G-Q67', 'G-b5'],                // 인건비 비율
    ['G-Q23', 'G-Q22', 'G-Q51', 'G-Q52', 'J-72'],     // 외부 교육기관·용역
    ['G-Q29', 'G-Q31', 'G-3gta', 'J-14', 'J-33'],     // 홍보비·행사비·기념품
    ['J-21', 'J-22', 'G-3gja', 'G-Q15', 'G-b9'],      // 장비·기자재
    ['G-Q44', 'G-Q46', 'G-3gtb', 'G-4-07', 'J-72'],   // 응시료
    ['J-21', 'J-49'],                                 // 견적서 부수
    ['J-36', 'G-Q54', 'G-Q55', 'G-Q56', 'G-4-09'],    // 현장실습
    ['J-51', 'G-Q11', 'G-Q8'],                        // 성과급·수당
    ['J-14', 'J-53', 'J-30', 'J-31'],                 // 식비
    ['J-13', 'J-69'],                                 // 주말·휴일 집행
    ['J-67', 'J-9', 'J-12'],                          // 예산 청구·지출 순서와 기한
    ['J-70', 'J-60']                                  // 서식 번호
  ];
  const STOP = new Set('사업 사업비 집행 혁신 지원 지원사업 전문대학 가능 경우 관련 해도 되나 되나요 하나요 있나요 인가요 얼마 얼마까지 어떻게 무엇 뭐가 뭐예요 알려줘 알려주세요 해야 하는데 그리고 우리 저희 때 수 것 좀 줘 주면 줘도 돼 돼요 됩니까 있어 있을까 할까 필요 필요해 필요한 사용'.split(' '));
  const JOSA = /(으로써|으로서|에서는|에게는|까지는|이라도|이라면|인가요|하나요|되나요|에서|에게|까지|부터|으로|이나|라도|처럼|보다|마다|이랑|하고|은|는|이|가|을|를|에|의|로|와|과|도|만|랑|나|요)$/;
  function clean(s) {
    return String(s).toLowerCase()
      .replace(/3,?000만 ?원?|30,?000,?000 ?원?/g, '3천만원 ')
      .replace(/[･·ㆍ∙]/g, '').replace(/[’‘'"“”]/g, '');
  }
  function toks(s) {
    const out = [];
    for (let w of clean(s).split(/[^0-9a-z가-힣%.]+/)) {
      if (!w) continue;
      if (/[가-힣]/.test(w)) {
        const b = w.length > 2 ? w.replace(JOSA, '') : w;
        if (b.length > 1 && !STOP.has(b)) out.push('w:' + b);
        const h = b.replace(/[^가-힣0-9]/g, '');
        for (let i = 0; i < h.length - 1; i++) if (!STOP.has(b)) out.push(h.slice(i, i + 2));
      } else if (w.length > 1 || /\d/.test(w)) out.push('w:' + w);
    }
    return out;
  }
  function build(docs) {
    const F = [['t', 3], ['kw', 2.6], ['path', 1], ['x', 1]];
    const df = new Map(), idx = [];
    let tot = 0;
    for (const d of docs) {
      const tf = new Map(); let len = 0;
      for (const [f, w] of F) for (const t of toks(d[f] || '')) { tf.set(t, (tf.get(t) || 0) + w); len += f === 'x' ? 1 : .3; }
      for (const t of tf.keys()) df.set(t, (df.get(t) || 0) + 1);
      idx.push({ d, tf, len }); tot += len;
    }
    const avg = tot / docs.length, N = docs.length, byId = new Map(docs.map(d => [d.id, d]));
    function score(qs) { // qs: Map token -> weight
      return idx.map(({ d, tf, len }) => {
        let s = 0;
        for (const [t, qw] of qs) {
          const f = tf.get(t); if (!f) continue;
          const n = df.get(t), idf = Math.log(1 + (N - n + .5) / (n + .5));
          s += qw * (t.startsWith('w:') ? 1.5 : .7) * idf * f * 2.2 / (f + 1.2 * (.35 + .65 * len / avg));
        }
        return { d, s };
      }).filter(r => r.s > 0).sort((a, b) => b.s - a.s);
    }
    function weights(q, w, m) {
      const put = (t, v) => m.set(t, Math.max(m.get(t) || 0, v));
      for (const t of toks(q)) put(t, w);
      for (const [re, ex] of SYN) if (re.test(q)) for (const t of toks(ex)) put(t, w * .75);
      return m;
    }
    // 질문과 직전 질문으로 원문을 고른다. 두 문서가 함께 들어가도록 문서별로 뽑고, 같은 주제의 원문을 함께 붙인다.
    // lean을 주면 적게 고른다: 질문과 가장 가까운 셋과 사람이 확인해 둔 근거(must)는 꼭 넣고, 나머지는 개수(max)와 글자 수(cap) 안에서만 채운다.
    function pick(q, prev, per, lean) {
      per = per || 8;
      const m = new Map(); if (prev) weights(prev, .35, m); weights(q, 1, m);
      const r = score(m), out = [], seen = new Set();
      const add = d => { if (d && !seen.has(d.id)) { seen.add(d.id); out.push(d); } };
      const top = r.length ? r[0].s : 0;
      const G = r.filter(x => x.d.d === 'G').slice(0, per), J = r.filter(x => x.d.d === 'J').slice(0, per);
      const main = [...G, ...J].filter(x => x.s > top * .18).sort((a, b) => b.s - a.s);
      if (lean) {
        // 개수보다 글자 수로 자른다: 부적정 사례처럼 짧지만 중요한 원문은 자리를 거의 차지하지 않는다. 넘치는 원문은 건너뛰고 더 짧은 것을 본다.
        const size = d => d.x.length + d.t.length + 30, cap = lean.cap || 5000, max = lean.max || 20; let used = 0;
        const put = (d, must) => { if (!d || seen.has(d.id) || (!must && (out.length >= max || used + size(d) > cap))) return; seen.add(d.id); out.push(d); used += size(d); };
        main.slice(0, 3).forEach(x => put(x.d, true));
        (lean.must || []).forEach(i => put(byId.get(i), true));
        main.slice(3, 5).forEach(x => put(x.d));
        const near = main.slice(0, 4).map(x => x.d.id);
        TOGETHER.filter(g => g.some(i => near.includes(i))).slice(0, 3).forEach(g => g.forEach(i => put(byId.get(i))));
        main.slice(5).forEach(x => put(x.d));
        return out;
      }
      main.slice(0, 5).forEach(x => add(x.d));
      // 한쪽 문서만 읽고 답하지 않도록, 같은 주제를 다룬 원문을 함께 넣는다
      const first = main.slice(0, 4).map(x => x.d.id);
      TOGETHER.filter(g => g.some(i => first.includes(i))).slice(0, 3).forEach(g => g.slice(0, 5).forEach(i => add(byId.get(i))));
      main.slice(5).forEach(x => add(x.d));
      return out;
    }
    return { pick, byId, rank: (q, n) => score(weights(q, 1, new Map())).slice(0, n || 6).map(x => x.d), byPage: (doc, p) => docs.filter(d => { if (d.d !== doc) return false; const a = d.p.split('~').map(Number); return p >= a[0] && p <= (a[1] || a[0]); }) };
  }
  root.GuideSearch = { build, toks };
})(typeof window !== 'undefined' ? window : globalThis);
