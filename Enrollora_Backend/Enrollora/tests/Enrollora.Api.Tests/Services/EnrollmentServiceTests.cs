using Enrollora.Api.DTOs;
using Enrollora.Api.Models;
using Enrollora.Api.Repositories;
using Enrollora.Api.Services;
using Enrollora.Api.Tests.TestData;
using Xunit;

namespace Enrollora.Api.Tests.Services;

public sealed class EnrollmentServiceTests
{
    [Fact]
    public async Task GetMineAsync_ReturnsOnlyTheRequestedStudentEnrollments()
    {
        using var database = new TestDbContextFactory();
        await using var context = database.CreateContext();
        var firstStudent = TestDataFactory.CreateApprovedStudent();
        var secondStudent = TestDataFactory.CreateApprovedStudent(2, "Bala Kumar", "bala@example.com");
        var firstCourse = TestDataFactory.CreateCourse();
        var secondCourse = TestDataFactory.CreateCourse(2, "Database Design");
        context.AddRange(firstStudent, secondStudent, firstCourse, secondCourse);
        await context.SaveChangesAsync();
        context.Enrollments.AddRange(
            TestDataFactory.CreateEnrollment(firstStudent.StudentId, firstCourse.CourseId),
            TestDataFactory.CreateEnrollment(secondStudent.StudentId, secondCourse.CourseId));
        await context.SaveChangesAsync();

        var service = CreateService(context);

        var result = await service.GetMineAsync(
            firstStudent.StudentId,
            new EnrollmentQuery(),
            CancellationToken.None);

        var enrollment = Assert.Single(result.Items);
        Assert.Equal(firstStudent.StudentId, enrollment.StudentId);
        Assert.Equal(firstStudent.Name, enrollment.StudentName);
        Assert.Equal(firstCourse.CourseName, enrollment.CourseName);
        Assert.Equal(1, result.TotalRecords);
    }

    [Fact]
    public async Task GetAllAsync_WithStatusAndSearchFilters_ReturnsMatchingEnrollment()
    {
        using var database = new TestDbContextFactory();
        await using var context = database.CreateContext();
        var firstStudent = TestDataFactory.CreateApprovedStudent();
        var secondStudent = TestDataFactory.CreateApprovedStudent(2, "Bala Kumar", "bala@example.com");
        var course = TestDataFactory.CreateCourse();
        context.AddRange(firstStudent, secondStudent, course);
        await context.SaveChangesAsync();
        context.Enrollments.AddRange(
            TestDataFactory.CreateEnrollment(firstStudent.StudentId, course.CourseId),
            TestDataFactory.CreateEnrollment(
                secondStudent.StudentId,
                course.CourseId,
                EnrollmentStatus.Cancelled));
        await context.SaveChangesAsync();

        var service = CreateService(context);

        var result = await service.GetAllAsync(
            new EnrollmentQuery
            {
                Search = "Asha",
                Status = EnrollmentStatus.Active
            }, CancellationToken.None);

        var enrollment = Assert.Single(result.Items);
        Assert.Equal(firstStudent.Name, enrollment.StudentName);
        Assert.Equal(EnrollmentStatus.Active, enrollment.Status);
        Assert.Equal(1, result.TotalRecords);
    }

    [Fact]
    public async Task CreateAsync_WithApprovedStudentAndAvailableCourse_CreatesActiveEnrollment()
    {
        using var database = new TestDbContextFactory();
        await using var context = database.CreateContext();
        var student = TestDataFactory.CreateApprovedStudent();
        var course = TestDataFactory.CreateCourse(capacity: 2);
        context.AddRange(student, course);
        await context.SaveChangesAsync();
        var service = CreateService(context);

        var result = await service.CreateAsync(
            student.StudentId,
            course.CourseId,
            CancellationToken.None);

        var savedEnrollment = Assert.Single(context.Enrollments);
        Assert.Equal(savedEnrollment.EnrollmentId, result.EnrollmentId);
        Assert.Equal(student.StudentId, result.StudentId);
        Assert.Equal(course.CourseId, result.CourseId);
        Assert.Equal(EnrollmentStatus.Active, result.Status);
        Assert.Equal(student.Name, result.StudentName);
        Assert.Equal(course.CourseName, result.CourseName);
    }

    [Fact]
    public async Task CreateAsync_WhenStudentIsNotApproved_ThrowsInvalidOperationException()
    {
        using var database = new TestDbContextFactory();
        await using var context = database.CreateContext();
        var student = TestDataFactory.CreatePendingStudent();
        var course = TestDataFactory.CreateCourse();
        context.AddRange(student, course);
        await context.SaveChangesAsync();
        var service = CreateService(context);

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.CreateAsync(student.StudentId, course.CourseId, CancellationToken.None));

        Assert.Equal("Only approved students can enroll.", exception.Message);
        Assert.Empty(context.Enrollments);
    }

    [Fact]
    public async Task CreateAsync_WhenEnrollmentAlreadyExists_ThrowsInvalidOperationException()
    {
        using var database = new TestDbContextFactory();
        await using var context = database.CreateContext();
        var student = TestDataFactory.CreateApprovedStudent();
        var course = TestDataFactory.CreateCourse();
        context.AddRange(student, course);
        await context.SaveChangesAsync();
        context.Enrollments.Add(TestDataFactory.CreateEnrollment(student.StudentId, course.CourseId));
        await context.SaveChangesAsync();
        var service = CreateService(context);

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.CreateAsync(student.StudentId, course.CourseId, CancellationToken.None));

        Assert.Equal("You already have an active enrollment in this course.", exception.Message);
        Assert.Single(context.Enrollments);
    }

    [Fact]
    public async Task CreateAsync_WhenCourseIsFull_ThrowsInvalidOperationException()
    {
        using var database = new TestDbContextFactory();
        await using var context = database.CreateContext();
        var enrolledStudent = TestDataFactory.CreateApprovedStudent();
        var waitingStudent = TestDataFactory.CreateApprovedStudent(2, "Bala Kumar", "bala@example.com");
        var course = TestDataFactory.CreateCourse(capacity: 1);
        context.AddRange(enrolledStudent, waitingStudent, course);
        await context.SaveChangesAsync();
        context.Enrollments.Add(TestDataFactory.CreateEnrollment(enrolledStudent.StudentId, course.CourseId));
        await context.SaveChangesAsync();
        var service = CreateService(context);

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.CreateAsync(waitingStudent.StudentId, course.CourseId, CancellationToken.None));

        Assert.Equal("This course has reached its enrollment capacity.", exception.Message);
        Assert.Single(context.Enrollments);
    }

    [Fact]
    public async Task CreateAsync_WhenCourseDoesNotExist_ThrowsKeyNotFoundException()
    {
        using var database = new TestDbContextFactory();
        await using var context = database.CreateContext();
        var student = TestDataFactory.CreateApprovedStudent();
        context.Students.Add(student);
        await context.SaveChangesAsync();
        var service = CreateService(context);

        var exception = await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            service.CreateAsync(student.StudentId, 999, CancellationToken.None));

        Assert.Equal("Course was not found.", exception.Message);
        Assert.Empty(context.Enrollments);
    }

    private static EnrollmentService CreateService(Enrollora.Api.Data.ApplicationDbContext context) =>
        new(
            context,
            new Repository<Enrollment>(context),
            new Repository<Student>(context),
            new Repository<Course>(context));
}
