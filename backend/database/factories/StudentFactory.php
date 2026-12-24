<?php

namespace Database\Factories;

use App\Models\Student;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Student>
 */
class StudentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory()->student(),
            'name' => fake()->name(),
            'email' => function (array $attributes) {
                return User::find($attributes['user_id'])->email;
            },
            'phone' => fake()->numerify('059#######'),
            'address' => fake()->city(),
            'date_of_birth' => fake()->dateTimeBetween('-19 years', '-15 years')->format('Y-m-d'),
            'academic_year' => fake()->randomElement(['Grade 10', 'Grade 11', 'Grade 12']),
        ];
    }
}
