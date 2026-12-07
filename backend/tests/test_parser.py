"""
Test suite for backend/pipeline/parser.py

Tests valid and malformed CSV/JSON network log parsing.
"""

import pytest
from pipeline.parser import (
    parse_csv,
    parse_json,
    parse_logs,
    FileSizeError,
    MAX_BYTES,
)


# Valid test data
VALID_CSV_CONTENT = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status,bytes
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,ok,1024
2024-01-15T10:31:00+00:00,192.168.1.101,10.0.0.6,443,tcp,failed,0
2024-01-15T10:32:00-05:00,192.168.1.102,10.0.0.7,80,http,blocked,2048
"""

VALID_JSON_CONTENT = b"""[
  {
    "timestamp": "2024-01-15T10:30:00Z",
    "src_ip": "192.168.1.100",
    "dst_ip": "10.0.0.5",
    "dst_port": 22,
    "protocol": "tcp",
    "status": "ok",
    "bytes": 1024
  },
  {
    "timestamp": "2024-01-15T10:31:00+00:00",
    "src_ip": "192.168.1.101",
    "dst_ip": "10.0.0.6",
    "dst_port": 443,
    "protocol": "tcp",
    "status": "failed",
    "bytes": 0
  }
]"""


class TestValidInputs:
    """Test parsing of valid CSV and JSON inputs."""

    def test_parse_valid_csv(self):
        rows = parse_csv(VALID_CSV_CONTENT)
        assert len(rows) == 3
        assert rows[0]["timestamp"] == "2024-01-15T10:30:00Z"
        assert rows[0]["src_ip"] == "192.168.1.100"
        assert rows[0]["dst_ip"] == "10.0.0.5"
        assert rows[0]["dst_port"] == 22
        assert rows[0]["protocol"] == "tcp"
        assert rows[0]["status"] == "ok"
        assert rows[0]["bytes"] == 1024

    def test_parse_valid_json(self):
        rows = parse_json(VALID_JSON_CONTENT)
        assert len(rows) == 2
        assert rows[0]["timestamp"] == "2024-01-15T10:30:00Z"
        assert rows[0]["src_ip"] == "192.168.1.100"
        assert rows[0]["bytes"] == 1024

    def test_parse_logs_csv_dispatch(self):
        rows = parse_logs("network.csv", VALID_CSV_CONTENT)
        assert len(rows) == 3

    def test_parse_logs_json_dispatch(self):
        rows = parse_logs("network.json", VALID_JSON_CONTENT)
        assert len(rows) == 2

    def test_bytes_field_missing_defaults_to_zero(self):
        csv_no_bytes = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,ok
"""
        rows = parse_csv(csv_no_bytes)
        assert rows[0]["bytes"] == 0

    def test_bytes_field_empty_string_defaults_to_zero(self):
        csv_empty_bytes = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status,bytes
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,ok,
"""
        rows = parse_csv(csv_empty_bytes)
        assert rows[0]["bytes"] == 0

    def test_bytes_field_null_defaults_to_zero(self):
        json_null_bytes = b"""[{
            "timestamp": "2024-01-15T10:30:00Z",
            "src_ip": "192.168.1.100",
            "dst_ip": "10.0.0.5",
            "dst_port": 22,
            "protocol": "tcp",
            "status": "ok",
            "bytes": null
        }]"""
        rows = parse_json(json_null_bytes)
        assert rows[0]["bytes"] == 0

    def test_port_boundary_values(self):
        csv_min_port = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,1,tcp,ok
"""
        rows = parse_csv(csv_min_port)
        assert rows[0]["dst_port"] == 1

        csv_max_port = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,65535,tcp,ok
"""
        rows = parse_csv(csv_max_port)
        assert rows[0]["dst_port"] == 65535

    def test_timezone_formats_accepted(self):
        """Test various timezone format variations."""
        csv_tz = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,ok
2024-01-15T10:30:00+00:00,192.168.1.101,10.0.0.6,22,tcp,ok
2024-01-15T10:30:00-05:00,192.168.1.102,10.0.0.7,22,tcp,ok
2024-01-15T10:30:00+05:30,192.168.1.103,10.0.0.8,22,tcp,ok
"""
        rows = parse_csv(csv_tz)
        assert len(rows) == 4


class TestBytesValidation:
    """Test bytes field validation."""

    def test_negative_bytes_rejected(self):
        csv_negative = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status,bytes
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,ok,-100
"""
        with pytest.raises(ValueError, match=r"Row 2:.*'bytes' cannot be negative"):
            parse_csv(csv_negative)

    def test_invalid_bytes_type_rejected(self):
        csv_invalid = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status,bytes
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,ok,abc
"""
        with pytest.raises(ValueError, match=r"Row 2:.*'bytes' must be a valid integer"):
            parse_csv(csv_invalid)

    def test_float_bytes_rejected(self):
        csv_float = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status,bytes
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,ok,123.45
"""
        with pytest.raises(ValueError, match=r"Row 2:.*'bytes' must be a valid integer"):
            parse_csv(csv_float)

    def test_zero_bytes_accepted(self):
        csv_zero = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status,bytes
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,ok,0
"""
        rows = parse_csv(csv_zero)
        assert rows[0]["bytes"] == 0

    def test_large_bytes_accepted(self):
        csv_large = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status,bytes
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,ok,999999999
"""
        rows = parse_csv(csv_large)
        assert rows[0]["bytes"] == 999999999


class TestIPValidation:
    """Test IP address validation."""

    def test_empty_src_ip_rejected(self):
        csv_empty_src = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,,10.0.0.5,22,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 2:.*'src_ip' cannot be empty"):
            parse_csv(csv_empty_src)

    def test_empty_dst_ip_rejected(self):
        csv_empty_dst = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,192.168.1.100,,22,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 2:.*'dst_ip' cannot be empty"):
            parse_csv(csv_empty_dst)

    def test_whitespace_only_src_ip_rejected(self):
        csv_whitespace = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,   ,10.0.0.5,22,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 2:.*'src_ip' cannot be empty"):
            parse_csv(csv_whitespace)

    def test_whitespace_only_dst_ip_rejected(self):
        csv_whitespace = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,192.168.1.100,   ,22,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 2:.*'dst_ip' cannot be empty"):
            parse_csv(csv_whitespace)


class TestTimestampValidation:
    """Test timestamp validation including timezone requirements."""

    def test_timestamp_without_timezone_rejected(self):
        csv_no_tz = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00,192.168.1.100,10.0.0.5,22,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 2:.*must include timezone information"):
            parse_csv(csv_no_tz)

    def test_empty_timestamp_rejected(self):
        csv_empty_ts = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
,192.168.1.100,10.0.0.5,22,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 2:.*'timestamp' cannot be empty"):
            parse_csv(csv_empty_ts)

    def test_invalid_timestamp_format_rejected(self):
        csv_invalid_ts = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
not-a-timestamp,192.168.1.100,10.0.0.5,22,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 2:.*not valid ISO 8601"):
            parse_csv(csv_invalid_ts)

    def test_date_only_no_time_rejected(self):
        """Date-only format (without time) should be rejected."""
        csv_date_only = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15,192.168.1.100,10.0.0.5,22,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 2:.*must include time component"):
            parse_csv(csv_date_only)


class TestPortValidation:
    """Test port number validation."""

    def test_port_zero_rejected(self):
        csv_port_zero = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,0,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 2:.*'dst_port'.*out of range"):
            parse_csv(csv_port_zero)

    def test_port_negative_rejected(self):
        csv_port_negative = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,-1,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 2:.*'dst_port'.*out of range"):
            parse_csv(csv_port_negative)

    def test_port_too_large_rejected(self):
        csv_port_large = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,65536,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 2:.*'dst_port'.*out of range"):
            parse_csv(csv_port_large)

    def test_port_non_integer_rejected(self):
        csv_port_string = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,ssh,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 2:.*'dst_port' must be an integer"):
            parse_csv(csv_port_string)


class TestStatusValidation:
    """Test status field validation."""

    def test_invalid_status_rejected(self):
        csv_invalid_status = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,invalid
"""
        with pytest.raises(ValueError, match=r"Row 2:.*'status' must be one of"):
            parse_csv(csv_invalid_status)

    def test_status_case_insensitive(self):
        csv_mixed_case = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,OK
2024-01-15T10:31:00Z,192.168.1.101,10.0.0.6,22,tcp,Failed
2024-01-15T10:32:00Z,192.168.1.102,10.0.0.7,22,tcp,BLOCKED
"""
        rows = parse_csv(csv_mixed_case)
        assert rows[0]["status"] == "ok"
        assert rows[1]["status"] == "failed"
        assert rows[2]["status"] == "blocked"


class TestMissingColumns:
    """Test handling of missing required columns."""

    def test_missing_timestamp_rejected(self):
        csv_no_timestamp = b"""src_ip,dst_ip,dst_port,protocol,status
192.168.1.100,10.0.0.5,22,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 2:.*missing columns.*'timestamp'"):
            parse_csv(csv_no_timestamp)

    def test_missing_multiple_columns_rejected(self):
        csv_minimal = b"""timestamp,src_ip
2024-01-15T10:30:00Z,192.168.1.100
"""
        with pytest.raises(ValueError, match=r"Row 2:.*missing columns"):
            parse_csv(csv_minimal)


class TestEmptyFiles:
    """Test handling of empty files."""

    def test_empty_csv_rejected(self):
        csv_empty = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
"""
        with pytest.raises(ValueError, match=r"CSV file contains no data rows"):
            parse_csv(csv_empty)

    def test_empty_json_array_rejected(self):
        json_empty = b"[]"
        with pytest.raises(ValueError, match=r"JSON file contains no records"):
            parse_json(json_empty)


class TestJSONSpecific:
    """Test JSON-specific parsing and validation."""

    def test_json_not_array_rejected(self):
        json_object = b'{"timestamp": "2024-01-15T10:30:00Z"}'
        with pytest.raises(ValueError, match=r"JSON log file must be an array"):
            parse_json(json_object)

    def test_json_array_with_non_object_rejected(self):
        json_mixed = b'["not an object", {"timestamp": "2024-01-15T10:30:00Z"}]'
        with pytest.raises(ValueError, match=r"Record 1:.*expected an object"):
            parse_json(json_mixed)

    def test_json_invalid_syntax_rejected(self):
        json_invalid = b'[{"timestamp": "2024-01-15T10:30:00Z",}]'  # trailing comma
        with pytest.raises(ValueError, match=r"Invalid JSON"):
            parse_json(json_invalid)


class TestFileSize:
    """Test file size validation."""

    def test_file_too_large_rejected(self):
        large_content = b"x" * (MAX_BYTES + 1)
        with pytest.raises(FileSizeError, match=r"maximum allowed is 10 MB"):
            parse_logs("large.csv", large_content)

    def test_file_at_max_size_accepted(self):
        # Create a valid CSV at max size
        header = b"timestamp,src_ip,dst_ip,dst_port,protocol,status\n"
        row = b"2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,ok\n"
        # Fill up to MAX_BYTES
        num_rows = (MAX_BYTES - len(header)) // len(row)
        content = header + (row * num_rows)
        
        # Should not raise
        rows = parse_logs("maxsize.csv", content[:MAX_BYTES])
        assert len(rows) > 0


class TestUnsupportedFileType:
    """Test handling of unsupported file types."""

    def test_txt_file_rejected(self):
        with pytest.raises(ValueError, match=r"Unsupported file type '.txt'"):
            parse_logs("network.txt", b"some content")

    def test_xml_file_rejected(self):
        with pytest.raises(ValueError, match=r"Unsupported file type '.xml'"):
            parse_logs("network.xml", b"<root></root>")


class TestRowNumberAccuracy:
    """Test that error messages report accurate row numbers."""

    def test_csv_row_numbers_start_at_2(self):
        """CSV row numbers start at 2 (after header)."""
        csv_error_first_row = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,,10.0.0.5,22,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 2:"):
            parse_csv(csv_error_first_row)

    def test_csv_row_numbers_increment(self):
        """CSV row numbers increment correctly."""
        csv_error_third_row = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,ok
2024-01-15T10:31:00Z,192.168.1.101,10.0.0.6,22,tcp,ok
2024-01-15T10:32:00Z,,10.0.0.7,22,tcp,ok
"""
        with pytest.raises(ValueError, match=r"Row 4:"):
            parse_csv(csv_error_third_row)

    def test_json_row_numbers_start_at_1(self):
        """JSON record numbers start at 1."""
        json_error_first = b"""[
            {"timestamp": "2024-01-15T10:30:00Z", "src_ip": "", "dst_ip": "10.0.0.5", "dst_port": 22, "protocol": "tcp", "status": "ok"}
        ]"""
        with pytest.raises(ValueError, match=r"Row 1:"):
            parse_json(json_error_first)
