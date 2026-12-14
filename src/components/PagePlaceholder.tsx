import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/** Temporary content for pages that are not built yet. */
export function PagePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
    </Card>
  )
}
