'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';

function LineCallbackContent() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('กำลังเชื่อมบัญชี LINE...');

  useEffect(() => {
    async function linkLine() {
      const error = searchParams.get('error');
      if (error) {
        setStatus('error');
        setMessage(searchParams.get('error_description') ?? 'ยกเลิกหรือเชื่อม LINE ไม่สำเร็จ');
        return;
      }

      const code = searchParams.get('code');
      const state = searchParams.get('state');
      const savedState = sessionStorage.getItem('line_login_state');
      const redirectUri = sessionStorage.getItem('line_login_redirect_uri');

      if (!code || !state || !savedState || state !== savedState || !redirectUri) {
        setStatus('error');
        setMessage('ข้อมูลยืนยัน LINE Login ไม่ถูกต้อง กรุณาลองเชื่อมใหม่อีกครั้ง');
        return;
      }

      try {
        await api.users.linkLineLogin({ code, redirect_uri: redirectUri });
        sessionStorage.removeItem('line_login_state');
        sessionStorage.removeItem('line_login_redirect_uri');
        setStatus('success');
        setMessage('เชื่อมบัญชี LINE สำเร็จแล้ว');
      } catch (err: any) {
        setStatus('error');
        setMessage(err.message ?? 'เชื่อม LINE ไม่สำเร็จ');
      }
    }

    linkLine();
  }, [searchParams]);

  return (
    <div className="bg-white border border-gray-100 shadow-sm rounded-2xl p-8 max-w-md w-full text-center space-y-4">
      <div className={status === 'success' ? 'text-4xl text-emerald-600' : status === 'error' ? 'text-4xl text-red-600' : 'text-4xl text-blue-600'}>
        {status === 'success' ? '✓' : status === 'error' ? '!' : '...' }
      </div>
      <h1 className="text-xl font-bold text-gray-900">LINE Login</h1>
      <p className="text-sm text-gray-500">{message}</p>
      {status !== 'loading' && (
        <Link href="/dashboard" className="inline-flex justify-center bg-gray-900 text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-gray-800 transition-colors">
          กลับหน้า Dashboard
        </Link>
      )}
    </div>
  );
}

export default function LineCallbackPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <Suspense fallback={
        <div className="bg-white border border-gray-100 shadow-sm rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <div className="text-4xl text-blue-600">...</div>
          <h1 className="text-xl font-bold text-gray-900">LINE Login</h1>
          <p className="text-sm text-gray-500">กำลังเชื่อมบัญชี LINE...</p>
        </div>
      }>
        <LineCallbackContent />
      </Suspense>
    </div>
  );
}