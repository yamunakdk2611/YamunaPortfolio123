import { redirect } from 'next/navigation';

/** The separate listing page is gone; old links land on the home page's project slider. */
export default function Page() {
  redirect('/project');
}
