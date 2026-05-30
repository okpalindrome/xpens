import { parseHDFCEmail } from "@/lib/email/parsers/hdfc";

const SAMPLE_HTML = `
<html><body>
Dear Customer,<br>
Rs.1250.00 debited from account XXXX2345 to VPA merchant@upi on 15-05-2025.
UPI Ref number is 512345678901.
</body></html>
`;

const SAMPLE_HTML_2 = `
<html><body>
Rs.500.00 debited from a/c no. XX6789 to VPA food@ybl on 20-05-2025.
UPI Ref number is 609876543210.
</body></html>
`;

const HEADERS = { messageId: "msg1", date: "2025-05-15" };

describe("HDFC UPI email parser", () => {
  it("parses amount", () => {
    const result = parseHDFCEmail(SAMPLE_HTML, HEADERS);
    expect(result?.amount).toBe(1250.0);
  });

  it("parses receiver VPA", () => {
    const result = parseHDFCEmail(SAMPLE_HTML, HEADERS);
    expect(result?.receiver).toBe("merchant@upi");
  });

  it("parses account last digits", () => {
    const result = parseHDFCEmail(SAMPLE_HTML, HEADERS);
    expect(result?.source).toBe("2345");
  });

  it("parses UTR number", () => {
    const result = parseHDFCEmail(SAMPLE_HTML, HEADERS);
    expect(result?.utr).toBe("512345678901");
  });

  it("parses and converts date from DD-MM-YYYY to YYYY-MM-DD", () => {
    const result = parseHDFCEmail(SAMPLE_HTML, HEADERS);
    expect(result?.date).toBe("2025-05-15");
  });

  it("falls back to header date when date not in body", () => {
    const html = `<html><body>Rs.100.00 debited from account XXXX1234 to VPA test@upi. UPI Ref number is 123.</body></html>`;
    const result = parseHDFCEmail(html, { messageId: "m", date: "2025-06-01" });
    expect(result?.date).toBe("2025-06-01");
  });

  it("returns null for non-matching content", () => {
    const result = parseHDFCEmail("<html><body>Hello world</body></html>", HEADERS);
    expect(result).toBeNull();
  });

  it("parses second sample format", () => {
    const result = parseHDFCEmail(SAMPLE_HTML_2, { messageId: "msg2", date: "2025-05-20" });
    expect(result?.amount).toBe(500.0);
    expect(result?.receiver).toBe("food@ybl");
  });
});
