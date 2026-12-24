<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ChangePasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(LoginRequest $request): JsonResponse
    {
        // تحديد نوع المدخل هل هو بريد إلكتروني أم اسم مستخدم
        $field = filter_var($request->login, FILTER_VALIDATE_EMAIL) ? 'email' : 'username';

        // البحث عن المستخدم في قاعدة البيانات حسب الحقل المحدد
        $user = User::where($field, $request->login)->first();

        // التحقق من وجود المستخدم ومطابقة كلمة المرور المشفرة
        if (! $user || ! Hash::check($request->password, $user->password)) {
            return response()->json([
                'message' => 'Invalid credentials.',
            ], 401);
        }

        // منع تسجيل الدخول إذا كان الحساب معطلاً من الإدارة
        if (! $user->is_active) {
            return response()->json([
                'message' => 'Your account is deactivated. Please contact administration.',
            ], 403);
        }

        // إنشاء توكن دخول جديد عبر Sanctum وإرجاع النص الأصلي للواجهة
        $token = $user->createToken('auth_token')->plainTextToken;

        // إرجاع التوكن وبيانات المستخدم منسقة عبر UserResource
        return response()->json([
            'message' => 'Login successful.',
            'token' => $token,
            'user' => new UserResource($user),
        ], 200);
    }

    public function me(Request $request): JsonResponse
    {
        // إرجاع بيانات المستخدم المصادق عليه حالياً
        return response()->json([
            'user' => new UserResource($request->user()),
        ], 200);
    }

    public function logout(Request $request): JsonResponse
    {
        // حذف التوكن الخاص بالجلسة الحالية فقط دون التأثير على الأجهزة الأخرى
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logged out successfully.',
        ], 200);
    }

    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        // تحديث كلمة المرور على النموذج نفسه لتفعيل التشفير التلقائي في casts
        $request->user()->update([
            'password' => $request->validated('new_password'),
        ]);

        return response()->json([
            'message' => 'Password changed successfully.',
        ], 200);
    }
}
