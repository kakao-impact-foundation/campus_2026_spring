import { Suspense } from "react";
import Hero from "@/components/Hero";
import ProjectGrid from "@/components/ProjectGrid";
import SemesterSelect from "@/components/SemesterSelect";
import { Project } from "@/lib/types";
import {
  CURRENT_SEMESTER,
  CURRENT_SEMESTER_PROGRESS,
} from "@/lib/semesters";

// 학기 목록 페이지 본문 — 홈(/ = 현재 학기)과 /semesters/[sem] 이 공유한다.
// 히어로 통계는 넘겨받은 학기의 프로젝트만으로 집계하되, 제출 수집 중인
// 현재 학기는 확정 숫자(CURRENT_SEMESTER_PROGRESS)를 고정 표기한다.
export default function SemesterProjects({
  semester,
  semesters,
  projects,
}: {
  semester: string;
  semesters: string[]; // 드롭다운 목록 (최신순)
  projects: Project[]; // 해당 학기 프로젝트
}) {
  const progress =
    semester === CURRENT_SEMESTER ? CURRENT_SEMESTER_PROGRESS : null;

  const schools = new Set(projects.map((p) => p.school)).size;
  const orgs = new Set(projects.map((p) => p.org)).size;
  // 참가 학생 수 = 팀별 (팀장 1 + 팀원 명수) 합계
  // 과거 학기는 팀장 컬럼이 비어 있어 팀원 명수만 더해진다.
  const students = projects.reduce((sum, p) => {
    const members = p.members
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean).length;
    return sum + (p.leader.trim() ? 1 : 0) + members;
  }, 0);

  return (
    <>
      <Hero
        semester={semester}
        schools={progress ? progress.totals.schools : schools}
        orgs={progress ? progress.totals.orgs : orgs}
        students={progress ? progress.totals.students : students}
        projects={projects.length}
        teams={progress ? progress.totals.teams : undefined}
      />

      {/* 학기 전환 — 카드 그리드 상단 우측. 수집 중 안내는 같은 줄 좌측 */}
      {semesters.length > 1 && (
        <div className="mx-auto mb-6 flex max-w-[1280px] flex-wrap items-center justify-end gap-x-6 gap-y-3 px-8">
          {progress && (
            <p className="mr-auto text-[13.5px] font-medium text-muted">
              프로젝트 제출이 진행 중입니다 — 전체 {progress.totals.teams}팀 중{" "}
              {projects.length}팀 업로드 완료
            </p>
          )}
          <SemesterSelect semester={semester} semesters={semesters} />
        </div>
      )}

      {/* useSearchParams 사용 → 정적 export 빌드 위해 Suspense 경계 필요 */}
      <Suspense>
        <ProjectGrid semester={semester} projects={projects} />
      </Suspense>
    </>
  );
}
