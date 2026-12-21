import { redirect } from 'next/navigation';

// Parishioners are added from their household ("Thêm thành viên"), which sets
// their role and family links (platform docs/domain.md, "Families"). This old
// address sends people there.
export default function CreateParishionerPage() {
  redirect('/dashboard/households');
}
