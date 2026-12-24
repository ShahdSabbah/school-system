<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    // اختبار تسجيل الدخول باستخدام البريد الإلكتروني بنجاح
    public function test_user_can_login_with_email(): void
    {
        $user = User::factory()->admin()->create([
            'email' => 'admin@school.edu',
            'password' => 'password123',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'login' => $user->email,
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure(['message', 'token', 'user' => ['id', 'username', 'email', 'role']]);
    }

    // اختبار تسجيل الدخول باستخدام اسم المستخدم بنجاح
    public function test_user_can_login_with_username(): void
    {
        $user = User::factory()->student()->create([
            'username' => 'omar_test',
            'password' => 'password123',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'login' => $user->username,
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('user.username', 'omar_test');
    }

    // اختبار رفض تسجيل الدخول عند إدخال كلمة مرور خاطئة
    public function test_login_fails_with_invalid_credentials(): void
    {
        User::factory()->create([
            'email' => 'test@school.edu',
            'password' => 'password123',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'login' => 'test@school.edu',
            'password' => 'wrongpass',
        ]);

        $response->assertStatus(401);
    }

    // اختبار منع الحساب المعطل من تسجيل الدخول
    public function test_deactivated_user_cannot_login(): void
    {
        $user = User::factory()->create([
            'email' => 'inactive@school.edu',
            'password' => 'password123',
            'is_active' => false,
        ]);

        $response = $this->postJson('/api/auth/login', [
            'login' => $user->email,
            'password' => 'password123',
        ]);

        $response->assertStatus(403);
    }

    // اختبار منع الوصول لـ /api/auth/me بدون توكن
    public function test_me_requires_authentication(): void
    {
        $this->getJson('/api/auth/me')->assertStatus(401);
    }

    // اختبار استرجاع بيانات المستخدم الحالي ثم تسجيل الخروج وإلغاء التوكن
    public function test_authenticated_user_can_fetch_profile_and_logout(): void
    {
        $user = User::factory()->admin()->create([
            'password' => 'password123',
        ]);

        $token = $user->createToken('auth_token')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/auth/me')
            ->assertStatus(200)
            ->assertJsonPath('user.id', $user->id);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/auth/logout')
            ->assertStatus(200);

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    // التأكد من منع المستخدم المعطل من استخدام توكن قديم في المسارات المحمية
    public function test_deactivated_user_blocked_by_role_middleware(): void
    {
        $admin = User::factory()->admin()->create(['is_active' => false]);
        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/teachers')->assertStatus(403);
    }

    // اختبار تغيير كلمة المرور بنجاح والتحقق من إمكانية الدخول بالكلمة الجديدة
    public function test_authenticated_user_can_change_password(): void
    {
        $user = User::factory()->student()->create([
            'email' => 'student_pw@school.edu',
            'password' => 'oldpass123',
        ]);

        Sanctum::actingAs($user);

        $this->postJson('/api/auth/change-password', [
            'current_password' => 'oldpass123',
            'new_password' => 'newpass456',
            'new_password_confirmation' => 'newpass456',
        ])->assertStatus(200);

        $this->postJson('/api/auth/login', [
            'login' => 'student_pw@school.edu',
            'password' => 'newpass456',
        ])->assertStatus(200);
    }

    // اختبار رفض تغيير كلمة المرور عند خطأ الحالية أو تكرارها
    public function test_change_password_fails_with_wrong_current_or_same_password(): void
    {
        $user = User::factory()->student()->create([
            'password' => 'oldpass123',
        ]);

        Sanctum::actingAs($user);

        $this->postJson('/api/auth/change-password', [
            'current_password' => 'wrongpass',
            'new_password' => 'newpass456',
            'new_password_confirmation' => 'newpass456',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['current_password']);

        $this->postJson('/api/auth/change-password', [
            'current_password' => 'oldpass123',
            'new_password' => 'oldpass123',
            'new_password_confirmation' => 'oldpass123',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['new_password']);
    }
}
