using Enrollora.Api.Models;

namespace Enrollora.Api.Tests.TestData;

public static class TestDataFactory
{
    public static Student CreateApprovedStudent(
        int id = 1,
        string name = "Asha Kumar",
        string email = "asha@example.com") => new()
        {
            StudentId = id,
            Name = name,
            Email = email,
            PasswordHash = "hash",
            Department = "Computer Science",
            Age = 20,
            CGPA = 8m,
            Status = StudentStatus.Approved,
            RegisteredAt = DateTime.UtcNow.AddDays(-10)
        };

    public static Student CreatePendingStudent(int id = 2) => new()
    {
        StudentId = id,
        Name = "Pending Student",
        Email = $"pending{id}@example.com",
        PasswordHash = "hash",
        Department = "Computer Science",
        Age = 20,
        CGPA = 7m,
        Status = StudentStatus.Pending,
        RegisteredAt = DateTime.UtcNow.AddDays(-5)
    };

    public static Course CreateCourse(
        int id = 1,
        string name = "C# Fundamentals",
        int capacity = 3,
        bool isActive = true) => new()
        {
            CourseId = id,
            CourseName = name,
            Duration = "8 weeks",
            Fees = 15000m,
            Capacity = capacity,
            IsActive = isActive
        };

    public static Enrollment CreateEnrollment(
        int studentId,
        int courseId,
        EnrollmentStatus status = EnrollmentStatus.Active,
        DateTime? enrolledAt = null) => new()
        {
            StudentId = studentId,
            CourseId = courseId,
            Status = status,
            EnrolledAt = enrolledAt ?? DateTime.UtcNow.AddDays(-1)
        };
}
