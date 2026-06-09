const express = require('express');
const router = express.Router();
const Interview = require('../models/Interview');

router.get('/', async (req, res) => {
  try {
    const { candidateId, positionId, status, keyword } = req.query;
    const filter = {};
    if (candidateId) filter.candidateId = candidateId;
    if (positionId) filter.positionId = positionId;
    if (status) filter.status = status;
    if (keyword) {
      filter.$or = [
        { candidateName: { $regex: keyword, $options: 'i' } },
        { interviewNo: { $regex: keyword, $options: 'i' } }
      ];
    }
    const list = await Interview.find(filter).sort({ scheduledAt: -1 });
    res.json({ success: true, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const doc = await Interview.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: '面试不存在' });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const doc = new Interview(req.body);
    doc.notified = true;
    await doc.save();
    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const doc = await Interview.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!doc) return res.status(404).json({ success: false, message: '面试不存在' });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/:id/reschedule', async (req, res) => {
  try {
    const { scheduledAt, location, interviewers, meetingLink, duration, reason } = req.body;
    const doc = await Interview.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: '面试不存在' });
    if (doc.status !== '待面试' && doc.status !== '已改期') {
      return res.status(400).json({ success: false, message: '当前状态不允许改期' });
    }

    const historyRecord = {
      scheduledAt: doc.scheduledAt,
      location: doc.location,
      interviewers: doc.interviewers,
      rescheduledAt: new Date(),
      reason: reason || ''
    };

    if (!doc.rescheduleHistory) doc.rescheduleHistory = [];
    doc.rescheduleHistory.push(historyRecord);

    if (scheduledAt) doc.scheduledAt = scheduledAt;
    if (location !== undefined) doc.location = location;
    if (interviewers) doc.interviewers = interviewers;
    if (meetingLink !== undefined) doc.meetingLink = meetingLink;
    if (duration) doc.duration = duration;

    doc.status = '已改期';
    doc.notified = false;

    await doc.save();
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/:id/cancel', async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, message: '请填写取消原因' });
    }
    const doc = await Interview.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: '面试不存在' });
    if (doc.status !== '待面试' && doc.status !== '已改期') {
      return res.status(400).json({ success: false, message: '当前状态不允许取消' });
    }

    doc.status = '已取消';
    doc.cancelReason = reason.trim();
    doc.canceledAt = new Date();

    await doc.save();
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/:id/submit-evaluation', async (req, res) => {
  try {
    const doc = await Interview.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: '面试不存在' });
    if (doc.status !== '待面试' && doc.status !== '已改期') {
      return res.status(400).json({ success: false, message: '当前状态不可提交评价' });
    }

    const { dimensions, overallScore, overallEvaluation, recommendation } = req.body;
    doc.dimensions = dimensions;
    doc.overallScore = overallScore;
    doc.overallEvaluation = overallEvaluation;
    doc.recommendation = recommendation;
    doc.status = '已完成';
    doc.completedAt = new Date();

    await doc.save();
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await Interview.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
