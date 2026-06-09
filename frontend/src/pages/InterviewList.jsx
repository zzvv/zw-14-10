import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRecruit } from '../context/RecruitContext'
import { Plus, Search, Filter, Eye, CalendarClock, XCircle, X } from 'lucide-react'

const statusOptions = [
  { value: '', label: '全部状态' },
  { value: '待面试', label: '待面试' },
  { value: '已改期', label: '已改期' },
  { value: '已完成', label: '已完成' },
  { value: '已取消', label: '已取消' },
]

const statusBadge = {
  待面试: 'bg-blue-100 text-blue-700',
  已改期: 'bg-amber-100 text-amber-700',
  已完成: 'bg-emerald-100 text-emerald-700',
  已取消: 'bg-gray-100 text-gray-700',
}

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

export default function InterviewList() {
  const navigate = useNavigate()
  const {
    positions,
    candidates,
    interviews,
    loading,
    fetchInterviews,
    rescheduleInterview,
    cancelInterview,
  } = useRecruit()

  const [filters, setFilters] = useState({
    status: '',
    keyword: '',
  })

  const [rescheduleModal, setRescheduleModal] = useState(false)
  const [cancelModal, setCancelModal] = useState(false)
  const [currentInterview, setCurrentInterview] = useState(null)

  const [rescheduleForm, setRescheduleForm] = useState({
    scheduledAt: '',
    duration: '',
    location: '',
    meetingLink: '',
    interviewers: [{ name: '', email: '' }],
    reason: '',
  })
  const [cancelReason, setCancelReason] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchInterviews(filters)
  }, [fetchInterviews])

  const handleFilterChange = (key, value) => {
    const next = { ...filters, [key]: value }
    setFilters(next)
    fetchInterviews(next)
  }

  const getCandidateName = (candidateId) => {
    const c = candidates.find((x) => String(x.id) === String(candidateId))
    return c?.name || '-'
  }

  const getPositionName = (positionId) => {
    const p = positions.find((x) => String(x.id) === String(positionId))
    return p?.name || '-'
  }

  const openReschedule = (iv) => {
    setCurrentInterview(iv)
    setRescheduleForm({
      scheduledAt: formatLocalInput(iv.scheduledAt),
      duration: String(iv.duration || ''),
      location: iv.location || '',
      meetingLink: iv.meetingLink || '',
      interviewers:
        iv.interviewers?.length > 0
          ? iv.interviewers.map((i) => ({
              name: i.name || '',
              email: i.email || '',
            }))
          : [{ name: '', email: '' }],
      reason: '',
    })
    setRescheduleModal(true)
  }

  const openCancel = (iv) => {
    setCurrentInterview(iv)
    setCancelReason('')
    setCancelModal(true)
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
    if (!currentInterview) return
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
      await rescheduleInterview(currentInterview.id, payload)
      setRescheduleModal(false)
      setCurrentInterview(null)
      alert('改期成功，已通知相关面试官')
    } catch (err) {
      console.error(err)
      alert('改期失败：' + (err.response?.data?.message || err.message))
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = async () => {
    if (!currentInterview) return
    if (!cancelReason.trim()) {
      alert('请填写取消原因')
      return
    }
    setSaving(true)
    try {
      await cancelInterview(currentInterview.id, { reason: cancelReason.trim() })
      setCancelModal(false)
      setCurrentInterview(null)
      setCancelReason('')
      alert('面试已取消')
    } catch (err) {
      console.error(err)
      alert('取消失败：' + (err.response?.data?.message || err.message))
    } finally {
      setSaving(false)
    }
  }

  const canReschedule = (status) => status === '待面试' || status === '已改期'
  const canCancel = (status) => status === '待面试' || status === '已改期'

  const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">面试管理</h1>
        <button
          onClick={() => navigate('/interviews/new')}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          安排面试
        </button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="搜索候选人/职位"
              className="rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={filters.keyword}
              onChange={(e) => handleFilterChange('keyword', e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-400" />
            <select
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              {statusOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-700">
              <tr>
                <th className="px-4 py-3 text-left font-medium">候选人</th>
                <th className="px-4 py-3 text-left font-medium">职位</th>
                <th className="px-4 py-3 text-left font-medium">面试阶段</th>
                <th className="px-4 py-3 text-left font-medium">面试时间</th>
                <th className="px-4 py-3 text-left font-medium">地点/链接</th>
                <th className="px-4 py-3 text-left font-medium">状态</th>
                <th className="px-4 py-3 text-left font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading && (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-gray-500">
                    加载中...
                  </td>
                </tr>
              )}
              {!loading && interviews.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-gray-500">
                    暂无面试
                  </td>
                </tr>
              )}
              {!loading &&
                interviews.map((iv) => {
                  const showReschedule = canReschedule(iv.status)
                  const showCancel = canCancel(iv.status)
                  return (
                    <tr key={iv.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-900 font-medium">
                        {getCandidateName(iv.candidateId)}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {getPositionName(iv.positionId)}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {iv.stage || '-'}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {formatDate(iv.scheduledAt)}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {iv.meetingLink ? (
                          <a
                            href={iv.meetingLink}
                            target="_blank"
                            rel="noreferrer"
                            className="text-indigo-600 hover:underline"
                          >
                            {iv.location || '会议链接'}
                          </a>
                        ) : (
                          iv.location || '-'
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            statusBadge[iv.status] || 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {iv.status || '待面试'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 flex-wrap">
                          <button
                            onClick={() => navigate(`/interviews/${iv.id}`)}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            详情
                          </button>
                          {showReschedule && (
                            <button
                              onClick={() => openReschedule(iv)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-amber-700 hover:bg-amber-50"
                            >
                              <CalendarClock className="h-3.5 w-3.5" />
                              改期
                            </button>
                          )}
                          {showCancel && (
                            <button
                              onClick={() => openCancel(iv)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              取消
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>
      </div>

      {rescheduleModal && currentInterview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">面试改期</h3>
              <button
                onClick={() => {
                  setRescheduleModal(false)
                  setCurrentInterview(null)
                }}
                className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-2">
              候选人：
              <span className="font-medium text-gray-900">
                {getCandidateName(currentInterview.candidateId)}
              </span>
              {' · '}
              职位：
              <span className="font-medium text-gray-900">
                {getPositionName(currentInterview.positionId)}
              </span>
              {' · '}
              阶段：
              <span className="font-medium text-gray-900">
                {currentInterview.stage}
              </span>
            </p>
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
                onClick={() => {
                  setRescheduleModal(false)
                  setCurrentInterview(null)
                }}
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

      {cancelModal && currentInterview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900">取消面试</h3>
            <p className="text-sm text-gray-500 mt-2">
              候选人：
              <span className="font-medium text-gray-900">
                {getCandidateName(currentInterview.candidateId)}
              </span>
              {' · '}
              阶段：
              <span className="font-medium text-gray-900">
                {currentInterview.stage}
              </span>
            </p>
            <p className="mt-1 text-sm text-gray-500">
              请输入取消原因，此操作不可撤销，取消后将无法再提交评价。
            </p>
            <textarea
              rows={3}
              className="mt-4 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="例如：候选人临时有事 / 职位需求调整"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
            <div className="mt-4 flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setCancelModal(false)
                  setCurrentInterview(null)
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
    </div>
  )
}
