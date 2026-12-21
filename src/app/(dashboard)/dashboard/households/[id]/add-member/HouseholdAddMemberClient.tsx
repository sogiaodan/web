"use client";

import Link from "next/link";
import { useHouseholdDetailQuery } from "../../queries/useHouseholdDetailQuery";
import { AddMemberForm } from "./components/AddMemberForm";

export default function HouseholdAddMemberClient({ id }: { id: string }) {
  const { data: householdData, isLoading, error } = useHouseholdDetailQuery(id);

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <section className="p-8 flex-1 flex justify-center items-center bg-background-light">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        </section>
      </div>
    );
  }

  if (error || !householdData) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <section className="p-8 flex-1 flex justify-center items-center bg-background-light">
          Không thể tải dữ liệu hộ giáo.
        </section>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative">
      <header className="h-16 flex items-center justify-between px-4 md:px-8 border-b border-border-color bg-surface flex-shrink-0 sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <nav aria-label="Đường dẫn" className="flex items-center text-muted text-sm font-medium">
            <Link href="/dashboard/households" className="hidden sm:inline hover:text-primary">Hộ giáo</Link>
            <span aria-hidden="true" className="hidden sm:inline material-symbols-outlined text-sm text-muted/60 mx-1">chevron_right</span>
            <Link href={`/dashboard/households/${id}`} className="hover:text-primary">Chi tiết Hộ giáo</Link>
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-muted/60 mx-1">chevron_right</span>
            <h1 className="font-display font-bold text-lg text-primary">Thêm giáo dân</h1>
          </nav>
        </div>
      </header>
      
      <section className="p-4 md:p-8 flex-1 flex justify-center bg-background-light overflow-y-auto">
        <div className="w-full max-w-4xl pb-12">
          <AddMemberForm household={householdData} />
        </div>
      </section>
    </div>
  );
}
