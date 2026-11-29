import { JobScreen } from '@/components/studio/job-screen'

export const metadata = { title: 'Studio — Ma génération' }

export default async function StudioJobPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params
  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6">
      <JobScreen jobId={jobId} />
    </div>
  )
}
