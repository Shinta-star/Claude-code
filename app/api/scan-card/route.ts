import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session.userId) return NextResponse.json({ error: '認証が必要です' }, { status: 401 });

  const { imageBase64, mediaType } = await req.json();

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
              data: imageBase64,
            },
          },
          {
            type: 'text',
            text: `この名刺画像から以下の情報をJSONで抽出してください。見つからない場合は空文字列にしてください。
{
  "company_name": "会社名",
  "contact_person": "担当者名（姓名 フルネーム）",
  "phone": "電話番号（代表または携帯）",
  "email": "メールアドレス",
  "address": "住所",
  "department": "部署・役職"
}
JSONのみ返してください。マークダウンや説明文は不要です。`,
          },
        ],
      },
    ],
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '';
  const jsonMatch = text.match(/\{[\s\S]*\}/);

  if (!jsonMatch) {
    return NextResponse.json({ error: '名刺の読み取りに失敗しました。別の画像をお試しください。' }, { status: 422 });
  }

  const data = JSON.parse(jsonMatch[0]);
  return NextResponse.json(data);
}
