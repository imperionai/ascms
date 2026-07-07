// src/app/register/page.tsx
//
// Public registration page. Route sits outside the (admin)/(auth)/(coach)/
// (student) route groups since it's a public-facing page. Reachable by
// anonymous visitors because '/register' is listed in proxy.ts's
// PUBLIC_ROUTES, alongside the API routes it depends on
// (/api/registration/submit, /api/public/sports, /api/public/batches).

import type { Metadata } from 'next';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { RegistrationForm } from '@/components/public/registration/RegistrationForm';

export const metadata: Metadata = {
  title: 'Register — Arjuna Sports Club',
};

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 py-12">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Student Registration</CardTitle>
          <CardDescription>
            Fill out the form below to register for a sport at Arjuna Sports Club.
            An administrator will review your request before your account is activated.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RegistrationForm />
        </CardContent>
      </Card>
    </div>
  );
}