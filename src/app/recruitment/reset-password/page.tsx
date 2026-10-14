import { MemberPasswordReset } from "@/components/recruitment/member-reset";
import { Suspense } from "react";
export default function ResetPage() {
  return (
    <Suspense>
      <MemberPasswordReset />
    </Suspense>
  );
}
