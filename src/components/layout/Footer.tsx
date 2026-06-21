// src/components/layout/Footer.tsx

export default function Footer() {
  return (
    <footer className="h-12 border-t flex items-center px-6">
      <span className="text-sm text-muted-foreground">© {new Date().getFullYear()} Arjuna Sports Club</span>
    </footer>
  )
}