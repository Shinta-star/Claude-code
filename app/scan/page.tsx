'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';

type ExtractedData = {
  company_name: string;
  contact_person: string;
  phone: string;
  email: string;
  address: string;
  department: string;
};

type FormData = {
  company_name: string;
  contact_person: string;
  contact_info: string;
  action_plan: string;
};

export default function ScanPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [user, setUser] = useState<{ displayName: string } | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string>('');
  const [mediaType, setMediaType] = useState<string>('image/jpeg');
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [extracted, setExtracted] = useState<ExtractedData | null>(null);
  const [form, setForm] = useState<FormData>({
    company_name: '',
    contact_person: '',
    contact_info: '',
    action_plan: '',
  });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.json()).then(d => {
      if (!d.userId) router.push('/');
      else setUser({ displayName: d.displayName });
    });
  }, [router]);

  function processFile(file: File) {
    if (!file.type.startsWith('image/')) { setError('画像ファイルを選択してください'); return; }
    setMediaType(file.type as string);
    setExtracted(null);
    setSaved(false);
    setError('');
    const reader = new FileReader();
    reader.onload = e => {
      const result = e.target?.result as string;
      setImagePreview(result);
      const base64 = result.split(',')[1];
      setImageBase64(base64);
    };
    reader.readAsDataURL(file);
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, []);

  async function handleScan() {
    if (!imageBase64) return;
    setScanning(true);
    setError('');
    try {
      const res = await fetch('/api/scan-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, mediaType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'スキャンに失敗しました');
      setExtracted(data);
      const parts: string[] = [];
      if (data.phone) parts.push(`TEL: ${data.phone}`);
      if (data.email) parts.push(`Email: ${data.email}`);
      if (data.address) parts.push(`住所: ${data.address}`);
      if (data.department) parts.push(`部署: ${data.department}`);
      setForm({
        company_name: data.company_name || '',
        contact_person: data.contact_person || '',
        contact_info: parts.join(' / '),
        action_plan: '',
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'エラーが発生しました');
    } finally {
      setScanning(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '保存に失敗しました');
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'エラーが発生しました');
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setImagePreview(null);
    setImageBase64('');
    setExtracted(null);
    setSaved(false);
    setError('');
    setForm({ company_name: '', contact_person: '', contact_info: '', action_plan: '' });
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">📇</span>
            <div>
              <h1 className="font-bold text-gray-800 text-lg leading-none">名刺スキャナー</h1>
              <p className="text-xs text-gray-400">Sales CRM 連携</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {user && <span className="text-sm text-gray-600">{user.displayName}</span>}
            <a
              href="https://sales-crm-v2-rho.vercel.app/dashboard"
              target="_blank"
              rel="noreferrer"
              className="text-xs bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-full hover:bg-indigo-200 transition-colors"
            >
              CRM を開く →
            </a>
            <button
              onClick={handleLogout}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              ログアウト
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {saved ? (
          /* Success screen */
          <div className="bg-white rounded-2xl shadow-sm p-10 text-center">
            <div className="text-6xl mb-4">✅</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">登録完了！</h2>
            <p className="text-gray-500 mb-2">
              <strong>{form.company_name}</strong>（{form.contact_person}）を CRM に追加しました
            </p>
            <p className="text-sm text-gray-400 mb-8">ステータス「リード」で登録されました</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={handleReset}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg px-6 py-2.5 text-sm transition-colors"
              >
                次の名刺をスキャン
              </button>
              <a
                href="https://sales-crm-v2-rho.vercel.app/dashboard"
                target="_blank"
                rel="noreferrer"
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg px-6 py-2.5 text-sm transition-colors"
              >
                CRM で確認 →
              </a>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left: Upload */}
            <div className="space-y-4">
              <div
                className={`bg-white rounded-2xl shadow-sm border-2 border-dashed transition-colors cursor-pointer
                  ${dragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-blue-300'}
                  ${imagePreview ? 'p-3' : 'p-8'}`}
                onClick={() => !imagePreview && fileInputRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                {imagePreview ? (
                  <div className="relative">
                    <img src={imagePreview} alt="名刺プレビュー" className="w-full rounded-xl object-contain max-h-64" />
                    <button
                      onClick={e => { e.stopPropagation(); handleReset(); }}
                      className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white rounded-full w-7 h-7 text-sm flex items-center justify-center"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="text-5xl mb-3">📸</div>
                    <p className="font-medium text-gray-700">名刺の写真をアップロード</p>
                    <p className="text-sm text-gray-400 mt-1">クリックまたはドラッグ＆ドロップ</p>
                    <p className="text-xs text-gray-300 mt-2">JPG / PNG / HEIC 対応</p>
                  </div>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => e.target.files?.[0] && processFile(e.target.files[0])}
              />

              {imagePreview && !extracted && (
                <button
                  onClick={handleScan}
                  disabled={scanning}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold rounded-xl py-3 transition-colors flex items-center justify-center gap-2"
                >
                  {scanning ? (
                    <>
                      <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      AI が読み取り中...
                    </>
                  ) : (
                    '🔍 名刺をスキャン'
                  )}
                </button>
              )}

              {extracted && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-sm text-green-700">
                  ✅ 読み取り完了！右側で内容を確認・編集して登録してください
                </div>
              )}
            </div>

            {/* Right: Form */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="font-bold text-gray-800 mb-4">顧客情報</h2>

              {!extracted && !scanning && (
                <div className="text-center py-12 text-gray-300">
                  <div className="text-4xl mb-2">👈</div>
                  <p className="text-sm">名刺をスキャンすると<br />ここに情報が表示されます</p>
                </div>
              )}

              {scanning && (
                <div className="text-center py-12 text-gray-400">
                  <div className="text-4xl mb-3 animate-bounce">🔍</div>
                  <p className="text-sm">AI が名刺を解析中...</p>
                </div>
              )}

              {extracted && (
                <div className="space-y-4">
                  <Field
                    label="会社名 *"
                    value={form.company_name}
                    onChange={v => setForm(f => ({ ...f, company_name: v }))}
                    placeholder="株式会社〇〇"
                  />
                  <Field
                    label="担当者名 *"
                    value={form.contact_person}
                    onChange={v => setForm(f => ({ ...f, contact_person: v }))}
                    placeholder="山田 太郎"
                  />
                  <Field
                    label="連絡先（TEL / Email / 住所）"
                    value={form.contact_info}
                    onChange={v => setForm(f => ({ ...f, contact_info: v }))}
                    placeholder="TEL: 03-XXXX-XXXX / Email: xxx@xxx.co.jp"
                    multiline
                  />
                  <Field
                    label="メモ・アクション予定"
                    value={form.action_plan}
                    onChange={v => setForm(f => ({ ...f, action_plan: v }))}
                    placeholder="面談内容、次のアクションなど"
                    multiline
                  />

                  {error && (
                    <div className="bg-red-50 text-red-600 text-sm rounded-lg px-3 py-2">{error}</div>
                  )}

                  <button
                    onClick={handleSave}
                    disabled={saving || !form.company_name || !form.contact_person}
                    className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-semibold rounded-xl py-3 transition-colors"
                  >
                    {saving ? '登録中...' : '✅ CRM に顧客として登録'}
                  </button>

                  <p className="text-xs text-gray-400 text-center">
                    ステータス「リード」で登録されます
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {error && !extracted && (
          <div className="mt-4 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl px-4 py-3">
            {error}
          </div>
        )}
      </main>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  const cls =
    'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50';
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
      {multiline ? (
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          className={cls}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className={cls}
        />
      )}
    </div>
  );
}
