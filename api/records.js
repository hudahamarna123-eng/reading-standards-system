// دالة خادم لتخزين واسترجاع سجلات تقييم القراءة، مشتركة بين كل المعلمين.
// تستخدم Upstash Redis (تكامل مجاني متوفر مباشرة من متجر تكاملات Vercel).
// عند إضافة تكامل Upstash Redis من لوحة Vercel، يتم ضبط UPSTASH_REDIS_REST_URL
// و UPSTASH_REDIS_REST_TOKEN تلقائياً كمتغيّرات بيئة - لا حاجة لإدخالهما يدوياً.
import { Redis } from '@upstash/redis';

const RECORDS_KEY = 'reading_assessments';

export default async function handler(req, res) {
  // Vercel قد يضبط أسماء متغيرات مختلفة حسب طريقة الربط (تكامل قديم أو جديد)
  // لذلك نتحقق من كل الأسماء المحتملة لضمان عمل الاتصال دائماً.
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    return res.status(500).json({
      message: 'لم يتم ضبط قاعدة البيانات (Upstash Redis) بعد. أضِف تكامل Upstash Redis من متجر تكاملات Vercel أولاً.'
    });
  }

  const redis = new Redis({ url, token });

  try {
    if (req.method === 'GET') {
      const records = (await redis.get(RECORDS_KEY)) || [];
      return res.status(200).json({ records });
    }

    if (req.method === 'POST') {
      const { records } = req.body || {};
      if (!Array.isArray(records)) {
        return res.status(400).json({ message: 'صيغة البيانات غير صحيحة' });
      }
      await redis.set(RECORDS_KEY, records);
      return res.status(200).json({ success: true });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ message: 'Method not allowed' });
  } catch (error) {
    console.error('Records storage error:', error);
    return res.status(500).json({ message: error.message || 'خطأ غير متوقع في قاعدة البيانات' });
  }
}
