import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useRecruit } from '../context/RecruitContext'
import {
  ArrowLeft,
  CalendarClock,
  MapPin,
  Link as LinkIcon,
  Users,
  Clock,
  Edit3,
  XCircle,
  Plus,
  X,
  Star,
  MessageSquare,
  ThumbsUp,
} from 'lucide-react'

const API_BASE = '/api'

const typeOptions = [
  { value: '现场', label: '现场' },
  { value: '视频', label: '视频' },
  { value: '电话', label: '电话' },
]

const recommendationOptions = [
  { value: '强烈推荐', label: '强烈推荐' },
  { value: '推荐', label: '推荐' },
  { value: '一般', label: '一般' },
  { value: '不推荐', label: '不推荐' },
]

function formatDate(d) {
  if (!d) return '-'
  const date = new Date(d)
  if (isNaN(date.getTime())) return '-'
  return date.toLocaleString('zh-CN')
}

function formatLocalInput(d) {
  if (!d) return ''
  const date = new Date(d)
  if (isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const statusBadge = {
  待面试: 'bg-blue-100 text-blue-700',
  已改期: 'bg-amber-100 text-amber-700',
  已完成: 'bg-emerald-100 text-emerald-700',
  已取消: 'bg-gray-100 text-gray-700',
}

export default function InterviewDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    positions,
    candidates,
    interviews,
    rescheduleInterview,
    cancelInterview,
    submitEvaluation,
    fetchInterviews,
  } = useRecruit()

  const [interview, setInterview] = useState(null)
  const [loading, setLoading] = useState(false)

  const [rescheduleModal, setRescheduleModal] = useState(false)
  const [cancelModal, setCancelModal] = useState(false)
  const [evaluationModal, setEvaluationModal] = useState(false)

  const [rescheduleForm, setRescheduleForm] = useState({
    scheduledAt: '',
    duration: '',
    location: '',
    meetingLink: '',
    interviewers: [{ name: '', email: '' }],
    reason: '',
  })
  const [cancelReason, setCancelReason] = useState('')
  const [evaluationForm, setEvaluationForm] = useState({
    dimensions: [{ name: '', score: 3, weight: 1 }],
    overallScore: 3,
    overallEvaluation: '',
    recommendation: '一般',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const found = interviews.find((iv) => String(iv.id) === String(id))
    if (found) {
      setInterview(found)
    } else {
      setLoading(true)
      axios
        .get(`${API_BASE}/interviews/${id}`)
        .then((res) => setInterview(res.data.data))
        .catch((err) => console.error(err))
        .finally(() => setLoading(false))
    }
  }, [id, interviews])

  useEffect(() => {
    fetchInterviews()
  }, [fetchInterviews])

  const getCandidateName = (candidateId) => {
    const c = candidates.find((x) => String(x.id) === String(candidateId))
    return c?.name || '-'
  }

  const getPositionName = (positionId) => {
    const p = positions.find((x) => String(x.id) === String(positionId))
    return p?.name || '-'
  }

  const openReschedule = () => {
    if (!interview) return
    setRescheduleForm({
      scheduledAt: formatLocalInput(interview.scheduledAt),
      duration: String(interview.duration || ''),
      location: interview.location || '',
      meetingLink: interview.meetingLink || '',
      interviewers:
        interview.interviewers?.length > 0
          ? interview.interviewers.map((i) => ({
              name: i.name || '',
              email: i.email || '',
            }))
          : [{ name: '', email: '' }],
      reason: '',
    })
    setRescheduleModal(true)
  }

  const handleRescheduleChange = (key, value) => {
    setRescheduleForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleInterviewerChange = (idx, field, value) => {
    setRescheduleForm((prev) => {
      const next = [...prev.interviewers]
      next[idx] = { ...next[idx], [field]: value }
      return { ...prev, interviewers: next }
    })
  }

  const addInterviewer = () => {
    setRescheduleForm((prev) => ({
      ...prev,
      interviewers: [...prev.interviewers, { name: '', email: '' }],
    }))
  }

  const removeInterviewer = (idx) => {
    setRescheduleForm((prev) => ({
      ...prev,
      interviewers: prev.interviewers.filter((_, i) => i !== idx),
    }))
  }

  const handleReschedule = async () => {
    if (!rescheduleForm.scheduledAt) {
      alert('请填写面试时间')
      return
    }
    setSaving(true)
    try {
      const payload = {
        scheduledAt: rescheduleForm.scheduledAt,
        duration:
          rescheduleForm.duration === '' ? null : Number(rescheduleForm.duration),
        location: rescheduleForm.location,
        meetingLink: rescheduleForm.meetingLink,
        interviewers: rescheduleForm.interviewers.filter(
          (i) => i.name || i.email
        ),
        reason: rescheduleForm.reason,
      }
      await rescheduleInterview(id, payload)
      setRescheduleModal(false)
      alert('改期成功，已通知相关面试官')
    } catch (err) {
      console.error(err)
      alert('改期失败：' + (err.response?.data?.message || err.message))
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = async () => {
    if (!cancelReason.trim()) {
      alert('请填写取消原因')
      return
    }
    setSaving(true)
    try {
      await cancelInterview(id, { reason: cancelReason.trim() })
      setCancelModal(false)
      setCancelReason('')
      alert('面试已取消')
    } catch (err) {
      console.error(err)
      alert('取消失败：' + (err.response?.data?.message || err.message))
    } finally {
      setSaving(false)
    }
  }

  const openEvaluation = () => {
    if (!interview) return
    setEvaluationForm({
      dimensions:
        interview.dimensions?.length > 0
          ? interview.dimensions.map((d) => ({
              name: d.name || '',
              score: d.score || 3,
              weight: d.weight || 1,
            }))
          : [{ name: '', score: 3, weight: 1 }],
      overallScore: interview.overallScore || 3,
      overallEvaluation: interview.overallEvaluation || '',
      recommendation: interview.recommendation || '一般',
    })
    setEvaluationModal(true)
  }

  const handleDimensionChange = (idx, field, value) => {
    setEvaluationForm((prev) => {
      const next = [...prev.dimensions]
      next[idx] = { ...next[idx], [field]: value }
      return { ...prev, dimensions: next }
    })
  }

  const addDimension = () => {
    setEvaluationForm((prev) => ({
      ...prev,
      dimensions: [...prev.dimensions, { name: '', score: 3, weight: 1 }],
    }))
  }

  const removeDimension = (idx) => {
    setEvaluationForm((prev) => ({
      ...prev,
      dimensions: prev.dimensions.filter((_, i) => i !== idx),
    }))
  }

  const handleSubmitEvaluation = async () => {
    const validDims = evaluationForm.dimensions.filter((d) => d.name.trim())
    if (validDims.length === 0) {
      alert('请至少填写一个评价维度')
      return
    }
    setSaving(true)
    try {
      await submitEvaluation(id, {
        dimensions: validDims,
        overallScore: Number(evaluationForm.overallScore),
        overallEvaluation: evaluationForm.overallEvaluation,
        recommendation: evaluationForm.recommendation,
      })
      setEvaluationModal(false)
      alert('评价已提交')
    } catch (err) {
      console.error(err)
      alert('提交失败：' + (err.response?.data?.message || err.message))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="text-sm text-gray-500">加载中...</div>
  }

  if (!interview) {
    return <div className="text-sm text-gray-500">未找到面试信息</div>
  }

  const canReschedule = interview.status === '待面试' || interview.status === '已改期'
  const canCancel = interview.status === '待面试' || interview.status === '已改期'
  const canEvaluate = interview.status === '待面试' || interview.status === '已改期'

  const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">面试详情</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              编号：{interview.interviewNo}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canReschedule && (
            <button
              onClick={openReschedule}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100"
            >
              <CalendarClock className="h-4 w-4" />
              改期
            </button>
          )}
          {canCancel && (
            <button
              onClick={() => setCancelModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
            >
              <XCircle className="h-4 w-4" />
              取消面试
            </button>
          )}
          {canEvaluate && (
            <button
              onClick={openEvaluation}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Edit3 className="h-4 w-4" />
              提交评价
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between mb-6">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-gray-900">
              {interview.stage}
            </h2>
            <p className="text-sm text-gray-500">
              {typeOptions.find((t) => t.value === interview.type)?.label ||
                interview.type ||
                '面试'}
            </p>
          </div>
          <span
            className={`inline-flex rounded-full px-3 py-1 text-sm font-medium ${
              statusBadge[interview.status] || 'bg-gray-100 text-gray-700'
            }`}
          >
            {interview.status || '待面试'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-start gap-3 rounded-lg border border-gray-100 p-3">
            <Users className="h-5 w-5 text-gray-400 mt-0.5" />
            <div>
              <p className="text-xs text-gray-500">候选人</p>
              <p className="text-sm font-medium text-gray-900">
                {interview.candidateName || getCandidateName(interview.candidateId)}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-lg border border-gray-100 p-3">
            <ThumbsUp className="h-5 w-5 text-gray-400 mt-0.5" />
            <div>
              <p className="text-xs text-gray-500">职位</p>
              <p className="text-sm font-medium text-gray-900">
                {interview.positionName || getPositionName(interview.positionId)}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-lg border border-gray-100 p-3">
            <CalendarClock className="h-5 w-5 text-gray-400 mt-0.5" />
            <div>
              <p className="text-xs text-gray-500">面试时间</p>
              <p className="text-sm font-medium text-gray-900">
                {formatDate(interview.scheduledAt)}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-lg border border-gray-100 p-3">
            <Clock className="h-5 w-5 text-gray-400 mt-0.5" />
            <div>
              <p className="text-xs text-gray-500">时长</p>
              <p className="text-sm font-medium text-gray-900">
                {interview.duration || '-'} 分钟
              </p>
            </div>
          </div>
          {interview.location && (
            <div className="flex items-start gap-3 rounded-lg border border-gray-100 p-3">
              <MapPin className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-xs text-gray-500">面试地点</p>
                <p className="text-sm font-medium text-gray-900">
                  {interview.location}
                </p>
              </div>
            </div>
          )}
          {interview.meetingLink && (
            <div className="flex items-start gap-3 rounded-lg border border-gray-100 p-3">
              <LinkIcon className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-xs text-gray-500">会议链接</p>
                <a
                  href={interview.meetingLink}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-medium text-indigo-600 hover:underline"
                >
                  {interview.meetingLink}
                </a>
              </div>
            </div>
          )}
        </div>

        {Array.isArray(interview.interviewers) && interview.interviewers.length > 0 && (
          <div className="mt-4">
            <p className="text-xs text-gray-500 mb-2">面试官</p>
            <div className="flex flex-wrap gap-2">
              {interview.interviewers.map((interviewer, i) => (
                <span
                  key={i}
                  className="rounded-lg bg-gray-100 px-3 py-1.5 text-sm text-gray-700"
                >
                  {interviewer.name || interviewer.email || '-'}
                  {interviewer.email && interviewer.name && (
                    <span className="text-gray-400 ml-1.5">
                      {interviewer.email}
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}

        {interview.status === '已取消' && interview.cancelReason && (
          <div className="mt-4 rounded-lg border border-rose-100 bg-rose-50 p-3">
            <p className="text-xs font-medium text-rose-700">取消原因</p>
            <p className="text-sm text-rose-600 mt-1">
              {interview.cancelReason}
            </p>
            {interview.canceledAt && (
              <p className="text-xs text-rose-500 mt-1">
                取消时间：{formatDate(interview.canceledAt)}
              </p>
            )}
          </div>
        )}
      </div>

      {interview.status === '已完成' && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">评价结果</h3>
          {Array.isArray(interview.dimensions) && interview.dimensions.length > 0 && (
            <div className="space-y-3 mb-4">
              {interview.dimensions.map((d, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-lg border border-gray-100 p-3"
                >
                  <span className="text-sm font-medium text-gray-900">
                    {d.name}
                  </span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, s) => (
                      <Star
                        key={s}
                        className={`h-4 w-4 ${
                          s < (d.score || 0)
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-gray-200'
                        }`}
                      />
                    ))}
                    <span className="ml-2 text-sm text-gray-500">
                      {d.score || 0}/5
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-gray-100 p-3">
              <p className="text-xs text-gray-500">综合评分</p>
              <div className="flex items-center gap-1 mt-1">
                {Array.from({ length: 5 }).map((_, s) => (
                  <Star
                    key={s}
                    className={`h-5 w-5 ${
                      s < (interview.overallScore || 0)
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-gray-200'
                    }`}
                  />
                ))}
                <span className="ml-2 text-sm font-medium text-gray-900">
                  {interview.overallScore || 0}/5
                </span>
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 p-3">
              <p className="text-xs text-gray-500">推荐结论</p>
              <p className="text-sm font-medium text-gray-900 mt-1">
                {interview.recommendation || '-'}
              </p>
            </div>
          </div>
          {interview.overallEvaluation && (
            <div className="mt-4 rounded-lg border border-gray-100 p-3">
              <p className="text-xs text-gray-500 mb-1">综合评价</p>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">
                {interview.overallEvaluation}
              </p>
            </div>
          )}
          {interview.completedAt && (
            <p className="text-xs text-gray-400 mt-4">
              完成时间：{formatDate(interview.completedAt)}
            </p>
          )}
        </div>
      )}

      {Array.isArray(interview.rescheduleHistory) && interview.rescheduleHistory.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            改期记录
          </h3>
          <div className="relative">
            <div className="absolute left-4 top-0 bottom-0 w-px bg-gray-200" />
            <div className="space-y-5">
              {interview.rescheduleHistory
                .slice()
                .reverse()
                .map((record, idx) => (
                  <div key={idx} className="relative pl-10">
                    <div className="absolute left-2 top-1.5 h-5 w-5 rounded-full border-2 border-amber-500 bg-white" />
                    <div className="rounded-lg border border-gray-100 p-3">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs text-gray-500">
                          改期时间：{formatDate(record.rescheduledAt)}
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-gray-500">原时间：</span>
                          <span className="text-gray-900">
                            {formatDate(record.scheduledAt)}
                          </span>
                        </div>
                        {record.location && (
                          <div>
                            <span className="text-gray-500">原地点：</span>
                            <span className="text-gray-900">
                              {record.location}
                            </span>
                          </div>
                        )}
                      </div>
                      {Array.isArray(record.interviewers) && record.interviewers.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {record.interviewers.map((iv, i) => (
                            <span
                              key={i}
                              className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600"
                            >
                              原面试官：{iv.name || iv.email || '-'}
                            </span>
                          ))}
                        </div>
                      )}
                      {record.reason && (
                        <p className="text-xs text-gray-500 mt-2">
                          改期原因：{record.reason}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {rescheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">面试改期</h3>
              <button
                onClick={() => setRescheduleModal(false)}
                className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              修改面试时间、地点或面试官，改期后将通知相关面试官。
            </p>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">
                    面试时间 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    className={inputClass}
                    value={rescheduleForm.scheduledAt}
                    onChange={(e) =>
                      handleRescheduleChange('scheduledAt', e.target.value)
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">
                    时长（分钟）
                  </label>
                  <input
                    type="number"
                    min={1}
                    className={inputClass}
                    value={rescheduleForm.duration}
                    onChange={(e) =>
                      handleRescheduleChange('duration', e.target.value)
                    }
                    placeholder="60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">
                    面试地点
                  </label>
                  <input
                    className={inputClass}
                    value={rescheduleForm.location}
                    onChange={(e) =>
                      handleRescheduleChange('location', e.target.value)
                    }
                    placeholder="例如：会议室 A"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">
                    会议链接
                  </label>
                  <input
                    className={inputClass}
                    value={rescheduleForm.meetingLink}
                    onChange={(e) =>
                      handleRescheduleChange('meetingLink', e.target.value)
                    }
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">
                    面试官
                  </label>
                  <button
                    type="button"
                    onClick={addInterviewer}
                    className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200"
                  >
                    <Plus className="h-3 w-3" />
                    添加面试官
                  </button>
                </div>
                {rescheduleForm.interviewers.map((interviewer, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      className={inputClass}
                      placeholder="姓名"
                      value={interviewer.name}
                      onChange={(e) =>
                        handleInterviewerChange(idx, 'name', e.target.value)
                      }
                    />
                    <input
                      className={inputClass}
                      placeholder="邮箱"
                      value={interviewer.email}
                      onChange={(e) =>
                        handleInterviewerChange(idx, 'email', e.target.value)
                      }
                    />
                    {rescheduleForm.interviewers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeInterviewer(idx)}
                        className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">
                  改期原因
                </label>
                <textarea
                  rows={2}
                  className={inputClass}
                  value={rescheduleForm.reason}
                  onChange={(e) =>
                    handleRescheduleChange('reason', e.target.value)
                  }
                  placeholder="选填"
                />
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setRescheduleModal(false)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handleReschedule}
                disabled={saving}
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-60"
              >
                {saving ? '保存中...' : '确认改期'}
              </button>
            </div>
          </div>
        </div>
      )}

      {cancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900">取消面试</h3>
            <p className="mt-1 text-sm text-gray-500">
              请输入取消原因，此操作不可撤销，取消后将无法再提交评价。
            </p>
            <textarea
              rows={3}
              className="mt-4 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="例如：候选人临时有事"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
            <div className="mt-4 flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setCancelModal(false)
                  setCancelReason('')
                }}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                返回
              </button>
              <button
                onClick={handleCancel}
                disabled={saving}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {saving ? '处理中...' : '确认取消'}
              </button>
            </div>
          </div>
        </div>
      )}

      {evaluationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                提交面试评价
              </h3>
              <button
                onClick={() => setEvaluationModal(false)}
                className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">
                    <MessageSquare className="inline h-4 w-4 mr-1" />
                    评价维度
                  </label>
                  <button
                    type="button"
                    onClick={addDimension}
                    className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200"
                  >
                    <Plus className="h-3 w-3" />
                    添加维度
                  </button>
                </div>
                {evaluationForm.dimensions.map((dim, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      className={`${inputClass} flex-1`}
                      placeholder="维度名称，如：专业能力"
                      value={dim.name}
                      onChange={(e) =>
                        handleDimensionChange(idx, 'name', e.target.value)
                      }
                    />
                    <select
                      className={inputClass}
                      style={{ width: 120 }}
                      value={dim.score}
                      onChange={(e) =>
                        handleDimensionChange(idx, 'score', Number(e.target.value))
                      }
                    >
                      {[1, 2, 3, 4, 5].map((s) => (
                        <option key={s} value={s}>
                          {s} 分
                        </option>
                      ))}
                    </select>
                    {evaluationForm.dimensions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeDimension(idx)}
                        className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">
                  综合评分
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        setEvaluationForm((prev) => ({ ...prev, overallScore: s }))
                      }
                      className="rounded p-1"
                    >
                      <Star
                        className={`h-7 w-7 ${
                          s <= evaluationForm.overallScore
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-gray-200'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm text-gray-500">
                    {evaluationForm.overallScore}/5
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">
                  推荐结论
                </label>
                <select
                  className={inputClass}
                  value={evaluationForm.recommendation}
                  onChange={(e) =>
                    setEvaluationForm((prev) => ({
                      ...prev,
                      recommendation: e.target.value,
                    }))
                  }
                >
                  {recommendationOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">
                  综合评价
                </label>
                <textarea
                  rows={4}
                  className={inputClass}
                  value={evaluationForm.overallEvaluation}
                  onChange={(e) =>
                    setEvaluationForm((prev) => ({
                      ...prev,
                      overallEvaluation: e.target.value,
                    }))
                  }
                  placeholder="请填写候选人的综合评价..."
                />
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setEvaluationModal(false)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handleSubmitEvaluation}
                disabled={saving}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? '提交中...' : '提交评价'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
