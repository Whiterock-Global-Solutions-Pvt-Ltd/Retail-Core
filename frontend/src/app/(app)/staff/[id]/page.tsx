import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { Button, PageHeader, PageSkeleton } from "@/components";
import { getAttendance, getHolidays, getRota, getWageInputs } from "@/lib/attendance/data";
import { getBranchAssignments, getEmploymentHistory, getStaffDocuments, getStaffMember } from "@/lib/staff/data";
import { StaffProfile } from "@/components/staff/StaffProfile";

import { Can } from "@/components/providers/AppProvider";
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const member = await getStaffMember(id);
  return { title: member ? member.name : "Employee not found" };
}

export default function EmployeeProfilePage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton label="Loading employee" />}>
      <EmployeeProfile params={params} />
    </Suspense>
  );
}

async function EmployeeProfile({ params }: Props) {
  const { id } = await params;
  const member = await getStaffMember(id);
  if (!member) notFound();

  // Everything about this one employee, from Staff and Attendance
  const [attendance, rota, holidays, wageInputs, assignments, history, documents] = await Promise.all([
    getAttendance(),
    getRota(),
    getHolidays(),
    getWageInputs(),
    getBranchAssignments(),
    getEmploymentHistory(),
    getStaffDocuments(id),
  ]);

  return (
    <>
      <PageHeader
        title={member.name}
        back={{ href: "/staff", label: "Back to staff" }}
        actions={
          <Can area="staff.list" action="edit">
            <Button href={`/staff/${member.id}/edit`} variant="secondary" icon={<Pencil className="size-4" aria-hidden="true" />}>
              Edit employee
            </Button>
          </Can>
        }
      />
      <StaffProfile
        member={member}
        attendance={attendance.filter((a) => a.employeeId === id)}
        rota={rota.filter((s) => s.employeeId === id)}
        holidays={holidays.filter((h) => h.employeeId === id)}
        wageInputs={wageInputs}
        assignments={assignments.filter((a) => a.employeeId === id)}
        history={history.filter((h) => h.employeeId === id)}
        documents={documents}
      />
    </>
  );
}