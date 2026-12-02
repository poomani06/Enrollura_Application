using Enrollora.Api.DTOs;
using Enrollora.Api.Models;
using Enrollora.Api.Repositories;
using Enrollora.Api.Services;
using Enrollora.Api.Tests.TestData;
using Xunit;

namespace Enrollora.Api.Tests.Services;

public sealed class CourseServiceTests
{
    [Fact]
    public async Task GetCoursesAsync_WithAvailabilityFilter_ReturnsMappedAvailableCourses()
    {
        using var database = new TestDbContextFactory();
        await using var context = database.CreateContext();
        var student = TestDataFactory.CreateApprovedStudent();
        var availableCourse = TestDataFactory.CreateCourse(1, "Available Course", 2);
        var fullCourse = TestDataFactory.CreateCourse(2, "Full Course", 1);
        context.AddRange(student, availableCourse, fullCourse);
        context.Enrollments.Add(TestDataFactory.CreateEnrollment(student.StudentId, fullCourse.CourseId));
        await context.SaveChangesAsync();

        var service = CreateService(context);

        var result = await service.GetCoursesAsync(
            new CourseQuery { Availability = "available" }, CancellationToken.None);

        Assert.Equal(1, result.TotalRecords);
        var course = Assert.Single(result.Items);
        Assert.Equal(availableCourse.CourseId, course.CourseId);
        Assert.Equal(0, course.EnrolledCount);
        Assert.Equal(2, course.AvailableSeats);
    }

    [Fact]
    public async Task GetCoursesAsync_WithFiltersAndSorting_ReturnsExpectedPage()
    {
        using var database = new TestDbContextFactory();
        await using var context = database.CreateContext();
        context.Courses.AddRange(
            TestDataFactory.CreateCourse(1, "C# Fundamentals", 10),
            new Course
            {
                CourseId = 2,
                CourseName = "Advanced SQL",
                Duration = "6 weeks",
                Fees = 25000m,
                Capacity = 20,
                IsActive = true
            },
            new Course
            {
                CourseId = 3,
                CourseName = "Inactive C#",
                Duration = "4 weeks",
                Fees = 10000m,
                Capacity = 10,
                IsActive = false
            });
        await context.SaveChangesAsync();

        var service = CreateService(context);

        var result = await service.GetCoursesAsync(
            new CourseQuery
            {
                Search = "Fundamentals",
                IsActive = true,
                SortBy = "fees",
                SortOrder = "desc",
                PageNumber = 1,
                PageSize = 10
            }, CancellationToken.None);

        var course = Assert.Single(result.Items);
        Assert.Equal("C# Fundamentals", course.CourseName);
        Assert.Equal(1, result.TotalRecords);
        Assert.Equal(1, result.TotalPages);
    }

    [Fact]
    public async Task CreateAsync_TrimsValuesAndPersistsCourse()
    {
        using var database = new TestDbContextFactory();
        await using var context = database.CreateContext();
        var service = CreateService(context);

        var result = await service.CreateAsync(
            new SaveCourseRequest
            {
                CourseName = "  Backend Development  ",
                Duration = " 12 weeks ",
                Fees = 18000m,
                Capacity = 25,
                IsActive = true
            }, CancellationToken.None);

        var savedCourse = await context.Courses.FindAsync(result.CourseId);
        Assert.NotNull(savedCourse);
        Assert.Equal("Backend Development", result.CourseName);
        Assert.Equal("12 weeks", result.Duration);
        Assert.Equal(18000m, savedCourse.Fees);
        Assert.Equal(25, savedCourse.Capacity);
    }

    [Fact]
    public async Task GetByIdAsync_WhenCourseDoesNotExist_ThrowsKeyNotFoundException()
    {
        using var database = new TestDbContextFactory();
        await using var context = database.CreateContext();
        var service = CreateService(context);

        var exception = await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            service.GetByIdAsync(999, CancellationToken.None));

        Assert.Equal("Course was not found.", exception.Message);
    }

    [Fact]
    public async Task UpdateAsync_WhenCapacityIsLowerThanActiveEnrollments_ThrowsInvalidOperationException()
    {
        using var database = new TestDbContextFactory();
        await using var context = database.CreateContext();
        var student = TestDataFactory.CreateApprovedStudent();
        var course = TestDataFactory.CreateCourse(capacity: 2);
        context.AddRange(student, course);
        context.Enrollments.Add(TestDataFactory.CreateEnrollment(student.StudentId, course.CourseId));
        await context.SaveChangesAsync();

        var service = CreateService(context);

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.UpdateAsync(
                course.CourseId,
                new SaveCourseRequest
                {
                    CourseName = "Updated Course",
                    Duration = "4 weeks",
                    Fees = 12000m,
                    Capacity = 0,
                    IsActive = true
                }, CancellationToken.None));

        Assert.Equal("Capacity cannot be lower than current active enrollments.", exception.Message);
    }

    [Fact]
    public async Task DeactivateAsync_WhenCourseExists_MarksCourseInactive()
    {
        using var database = new TestDbContextFactory();
        await using var context = database.CreateContext();
        var course = TestDataFactory.CreateCourse();
        context.Courses.Add(course);
        await context.SaveChangesAsync();

        var service = CreateService(context);

        await service.DeactivateAsync(course.CourseId, CancellationToken.None);

        var savedCourse = await context.Courses.FindAsync(course.CourseId);
        Assert.NotNull(savedCourse);
        Assert.False(savedCourse.IsActive);
    }

    private static CourseService CreateService(Enrollora.Api.Data.ApplicationDbContext context) =>
        new(
            new Repository<Course>(context),
            new Repository<Enrollment>(context));
}
