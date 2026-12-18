using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Abipesca.Infra.Context;

/// <summary>
/// Columns are "timestamp without time zone" (data-model) holding UTC wall-clock values.
/// Writes drop the Kind (Npgsql rejects Kind=Utc for this type); reads come back as Kind=Utc.
/// </summary>
public class UtcDateTimeConverter : ValueConverter<DateTime, DateTime>
{
    public UtcDateTimeConverter()
        : base(v => ToStore(v), v => DateTime.SpecifyKind(v, DateTimeKind.Utc)) { }

    internal static DateTime ToStore(DateTime value) =>
        DateTime.SpecifyKind(value.Kind == DateTimeKind.Local ? value.ToUniversalTime() : value, DateTimeKind.Unspecified);
}

public class NullableUtcDateTimeConverter : ValueConverter<DateTime?, DateTime?>
{
    public NullableUtcDateTimeConverter()
        : base(
            v => v.HasValue ? UtcDateTimeConverter.ToStore(v.Value) : v,
            v => v.HasValue ? DateTime.SpecifyKind(v.Value, DateTimeKind.Utc) : v) { }
}
