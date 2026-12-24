// 학기별 주제 카테고리 ↔ 사회혁신조직 매핑 + 테마색 (단일 진실 소스)
// 카드 태그 · 사이드바 · 상세 페이지 액센트가 모두 여기서 색/분류를 가져온다.
// 학기 카테고리가 바뀌면 SEMESTER_CATEGORY_ORGS 에 학기 키를 추가하면 되고,
// 신규 조직은 해당 학기 카테고리 배열에만 등록하면 된다.

export type Category = string;

// 카카오임팩트 주니어스쿨 포럼 식순 타이틀 색에서 추출 + 26-2 추가 카테고리 파스텔.
// 학기별 카테고리 이름이 달라 한 맵에 모두 담는다. (지역소멸은 두 학기 공용)
export const CATEGORY_COLOR: Record<string, string> = {
  // 26-1
  기후: "#8ee6c2",
  "사회적 포용": "#c0c0ff",
  마음건강: "#ffb8ff",
  지역소멸: "#ffe682",
  // 26-2 (fall-mid 아카이브와 동일 톤, 중복이던 접근성·교육/제도만 구분색)
  "기후/환경": "#8ee6c2",
  사회적포용: "#c0c0ff",
  접근성: "#aadcff",
  "마음건강/돌봄": "#ffb8ff",
  "교육/제도": "#ffcfa8",
};

// 학기 → (카테고리 → 조직 목록). 객체 키 순서가 사이드바 노출 순서.
// 조직 표기는 DB 시트의 "함께한 사회혁신조직" 값 기준 (아직 미제출 조직은
// fall-mid 아카이브 표기 — 공백 차이는 categoryOf 가 무시하고 매칭한다).
export const SEMESTER_CATEGORY_ORGS: Record<
  string,
  Record<Category, string[]>
> = {
  "2026-1": {
    기후: ["경기연구원", "서울환경연합", "넷스파"],
    "사회적 포용": ["이주민통번역센터 링크", "공익법단체 두루", "안무서운회사"],
    마음건강: ["마인드풀커넥트", "토닥토닥 협동조합"],
    지역소멸: ["다로리인", "협동조합 청풍", "옥천신문", "스튜디오 우당탕탕"],
  },
  "2026-2": {
    "기후/환경": ["경기연구원", "서울환경연합", "자원(ZAONE)"],
    사회적포용: ["공익법센터 어필", "아시안허브", "안무서운회사", "커뮤니T"],
    접근성: [
      "링키지랩",
      "오롯플래닛",
      "조금다른주식회사",
      "주식회사 아립앤위립",
      "혜진원",
    ],
    "마음건강/돌봄": ["(주)그린테라피", "사단법인 온기", "토닥토닥협동조합"],
    지역소멸: ["(사)경북시민재단", "사회적기업(주)다로리인", "옥천신문사"],
    "교육/제도": ["거꾸로캠퍼스", "유난무브먼트", "중앙청소년문화의집"],
  },
};

// 해당 학기의 카테고리 목록 (노출 순서). 매핑이 없는 학기는 빈 배열.
export function categoriesOf(semester: string): Category[] {
  return Object.keys(SEMESTER_CATEGORY_ORGS[semester] ?? {});
}

// 조직명 비교 키 — 시트·아카이브 간 공백 표기 차이("조금다른 주식회사")를 무시.
const orgKey = (org: string) => org.replace(/\s+/g, "");

// 학기 → (정규화된 조직명 → 카테고리) 역방향 lookup
const ORG_TO_CATEGORY: Record<string, Record<string, Category>> =
  Object.fromEntries(
    Object.entries(SEMESTER_CATEGORY_ORGS).map(([sem, byCat]) => [
      sem,
      Object.fromEntries(
        Object.entries(byCat).flatMap(([cat, orgs]) =>
          orgs.map((org) => [orgKey(org), cat]),
        ),
      ),
    ]),
  );

export function categoryOf(
  semester: string,
  org: string,
): Category | undefined {
  return ORG_TO_CATEGORY[semester]?.[orgKey(org)];
}

// 사이드바 조직 버튼 ↔ 프로젝트 org 매칭에도 같은 비교 키를 쓴다.
export function sameOrg(a: string, b: string): boolean {
  return orgKey(a) === orgKey(b);
}
