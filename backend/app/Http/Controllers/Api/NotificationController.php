<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreNotificationRequest;
use App\Models\Notification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    // عرض الإشعارات الموجهة للمستخدم الحالي (شخصية أو عامة حسب دوره)
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $notifications = Notification::with('sender:id,username,role')
            ->where(function ($query) use ($user): void {
                // جلب الإشعارات المرسلة لهذا المستخدم شخصياً
                $query->where('recipient_id', $user->id)
                    // أو الإشعارات العامة بدون مستلم محدد والموجهة لدوره أو للجميع
                    ->orWhere(function ($q) use ($user): void {
                        $q->whereNull('recipient_id')
                            ->whereIn('target_role', ['all', $user->role]);
                    });
            })
            ->latest()
            ->paginate(15);

        return response()->json($notifications, 200);
    }

    // إرسال إشعار جديد من قبل المدير أو المعلم
    public function store(StoreNotificationRequest $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validated();

        // تقييد المعلم ليتمكن من إرسال الإشعارات للطلاب فقط حسب متطلبات النظام
        if ($user->isTeacher() && $validated['target_role'] !== 'student') {
            return response()->json([
                'message' => 'Teachers can only send notifications to students.',
            ], 403);
        }

        $notification = Notification::create([
            'sender_id' => $user->id,
            'recipient_id' => $validated['recipient_id'] ?? null,
            'target_role' => $validated['target_role'],
            'title' => $validated['title'],
            'message' => $validated['message'],
            'is_read' => false,
        ]);

        return response()->json([
            'message' => 'Notification sent successfully.',
            'data' => $notification->load('sender:id,username,role'),
        ], 201);
    }

    // تحديد الإشعار كمقروء من قبل المستلم
    public function markAsRead(Request $request, Notification $notification): JsonResponse
    {
        $user = $request->user();

        // التأكد من أن المستخدم الحالي مخول بقراءة هذا الإشعار
        $isDirectRecipient = $notification->recipient_id === $user->id;
        $isBroadcastRecipient = $notification->recipient_id === null
            && in_array($notification->target_role, ['all', $user->role], true);

        if (! $isDirectRecipient && ! $isBroadcastRecipient) {
            return response()->json([
                'message' => 'Forbidden.',
            ], 403);
        }

        $notification->update(['is_read' => true]);

        return response()->json([
            'message' => 'Notification marked as read.',
            'data' => $notification,
        ], 200);
    }
}
