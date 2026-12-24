<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    // تمرير الطلب إلى البوابة للتحقق من صلاحية المستخدم قبل الوصول للـ Controller
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        // جلب بيانات المستخدم المصادق عليه من التوكن
        $user = $request->user();

        // رفض الطلب إذا لم يكن هناك مستخدم مسجل دخول
        if (! $user) {
            return response()->json([
                'message' => 'Unauthenticated.',
            ], 401);
        }

        // منع الوصول إذا تم تعطيل الحساب من الإدارة حتى لو كان يملك توكن سابق
        if (! $user->is_active) {
            return response()->json([
                'message' => 'Your account is deactivated.',
            ], 403);
        }

        // التحقق من أن دور المستخدم الحالي موجود ضمن الأدوار المسموح لها بهذا المسار
        if (! in_array($user->role, $roles, true)) {
            return response()->json([
                'message' => 'Forbidden. You do not have permission to access this resource.',
            ], 403);
        }

        // السماح للطلب بالمرور وإكمال التنفيذ
        return $next($request);
    }
}
