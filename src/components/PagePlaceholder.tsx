import { PageHeader } from '@/components/PageHeader'
import { Card, CardDescription, CardHeader } from '@/components/ui/card'

/** Temporary content for pages that are not built yet. */
export function PagePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <>
      <PageHeader title={title} />
      <Card>
        <CardHeader>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
      </Card>
    </>
  )
}
