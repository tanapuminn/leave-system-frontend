'use client';

interface LineConnectButtonProps {
  connected: boolean;
}

function randomState() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export default function LineConnectButton({ connected }: LineConnectButtonProps) {
  function handleConnect() {
    const channelId = process.env.NEXT_PUBLIC_LINE_LOGIN_CHANNEL_ID;
    if (!channelId) {
      alert('ยังไม่ได้ตั้งค่า NEXT_PUBLIC_LINE_LOGIN_CHANNEL_ID');
      return;
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? window.location.origin;
    const redirectUri = `${appUrl.replace(/\/$/, '')}/line/callback`;
    const state = randomState();

    sessionStorage.setItem('line_login_state', state);
    sessionStorage.setItem('line_login_redirect_uri', redirectUri);

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: channelId,
      redirect_uri: redirectUri,
      state,
      scope: 'profile openid',
    });

    window.location.href = `https://access.line.me/oauth2/v2.1/authorize?${params.toString()}`;
  }

  return (
    <button
      type="button"
      onClick={handleConnect}
      className={connected
        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-sm px-4 py-1.5 rounded-xl hover:bg-emerald-100 transition-colors'
        : 'bg-white text-green-700 font-semibold text-sm px-4 py-1.5 rounded-xl hover:bg-green-50 transition-colors'}
    >
      {connected ? 'เชื่อม LINE แล้ว' : 'เชื่อม LINE'}
    </button>
  );
}