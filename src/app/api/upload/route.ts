import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createSupabaseServiceClient } from '@/lib/supabase-server'
import { extractTextFromPDF } from '@/lib/pdf'
import { runIntakePipeline } from '@/agents'

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

export async function POST(req: NextRequest) {
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  const formData = await req.formData().catch(() => null)
  if (!formData) {
    return NextResponse.json({ data: null, error: 'Invalid form data' }, { status: 400 })
  }

  const file = formData.get('file') as File | null
  if (!file) {
    return NextResponse.json({ data: null, error: 'No file provided' }, { status: 400 })
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ data: null, error: 'File too large (max 10MB)' }, { status: 400 })
  }

  if (file.type !== 'application/pdf') {
    return NextResponse.json({ data: null, error: 'Only PDF files are supported' }, { status: 400 })
  }

  try {
    const arrayBuffer = await file.arrayBuffer()
    const buffer      = Buffer.from(arrayBuffer)
    const docText     = await extractTextFromPDF(buffer)

    // Upload to Supabase Storage
    const supabase  = createSupabaseServiceClient()
    const fileName  = `${user!.id}/${Date.now()}-${file.name}`
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('task-documents')
      .upload(fileName, buffer, { contentType: 'application/pdf' })

    if (uploadError) throw uploadError

    const { data: { publicUrl } } = supabase.storage
      .from('task-documents')
      .getPublicUrl(uploadData.path)

    // Run intake pipeline
    const pipeline = await runIntakePipeline({
      raw:     file.name,
      userId:  user!.id,
      source:  'document',
      docText,
    })

    return NextResponse.json({
      data: {
        docUrl:      publicUrl,
        docText:     docText.slice(0, 500) + (docText.length > 500 ? '...' : ''),
        taskPreview: pipeline.intake,
      },
      error: null,
    })
  } catch (err) {
    return NextResponse.json({ data: null, error: String(err) }, { status: 500 })
  }
}
