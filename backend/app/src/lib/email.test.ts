import { describe, it, expect, vi, afterEach } from "vitest";
import type { EmailMessage, EmailService } from "./email.js";
import { SmtpEmailService, LogEmailService, createEmailService, expiryReminderEmail } from "./email.js";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("EmailService", () => {
  describe("LogEmailService", () => {
    it("should log email message without throwing", async () => {
      const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
      const service: EmailService = new LogEmailService();

      const message: EmailMessage = {
        to: "test@example.com",
        subject: "Test Subject",
        html: "<p>Test HTML</p>",
        text: "Test text",
      };

      await expect(service.send(message)).resolves.toBeUndefined();
      expect(logSpy).toHaveBeenCalled();

      logSpy.mockRestore();
    });

    it("should log with [email] prefix", async () => {
      const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
      const service: EmailService = new LogEmailService();

      const message: EmailMessage = {
        to: "test@example.com",
        subject: "Test Subject",
        html: "<p>Test HTML</p>",
      };

      await service.send(message);

      expect(logSpy).toHaveBeenCalledWith("[email]", expect.stringContaining("test@example.com"));

      logSpy.mockRestore();
    });
  });

  describe("createEmailService factory", () => {
    it("should return LogEmailService when host is empty", () => {
      const service = createEmailService({ host: "" });
      expect(service).toBeInstanceOf(LogEmailService);
    });

    it("should return LogEmailService when host is undefined", () => {
      const service = createEmailService({});
      expect(service).toBeInstanceOf(LogEmailService);
    });

    it("should return SmtpEmailService when host is provided", () => {
      const service = createEmailService({
        host: "localhost",
        port: 1025,
        username: "",
        password: "",
        from: "x@y.z",
      });
      expect(service).toBeInstanceOf(SmtpEmailService);
    });

    it("should return SmtpEmailService with default port and from", () => {
      const service = createEmailService({
        host: "localhost",
      });
      expect(service).toBeInstanceOf(SmtpEmailService);
    });
  });

  describe("SmtpEmailService", () => {
    it("should create transporter without auth when username is empty", () => {
      const service = new SmtpEmailService({
        host: "localhost",
        port: 1025,
        username: "",
        password: "",
        from: "test@example.com",
      });

      expect(service).toBeDefined();
      expect(service).toBeInstanceOf(SmtpEmailService);
    });

    it("should create transporter with auth when username is provided", () => {
      const service = new SmtpEmailService({
        host: "smtp.example.com",
        port: 587,
        username: "user@example.com",
        password: "password123",
        from: "test@example.com",
      });

      expect(service).toBeDefined();
      expect(service).toBeInstanceOf(SmtpEmailService);
    });

    it("should not throw during send call (mocked transporter)", async () => {
      const service = new SmtpEmailService({
        host: "localhost",
        port: 1025,
        username: "",
        password: "",
        from: "test@example.com",
      });

      const sendMailSpy = vi
        .spyOn(service["transporter"], "sendMail")
        .mockResolvedValue({ messageId: "test-id" } as never);

      const message: EmailMessage = {
        to: "recipient@example.com",
        subject: "Test",
        html: "<p>Test</p>",
      };

      await expect(service.send(message)).resolves.toBeUndefined();
      expect(sendMailSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          from: "test@example.com",
          to: "recipient@example.com",
          subject: "Test",
          html: "<p>Test</p>",
        }),
      );

      sendMailSpy.mockRestore();
    });
  });

  describe("expiryReminderEmail", () => {
    const params = {
      ownerEmail: "o@example.com",
      ownerName: null,
      listingTitle: "Pachet de icoane",
      listingId: "abc",
      expiresAt: "2026-12-20T00:00:00.000Z",
      variant: "azi" as const,
      unsubscribeUserId: "u1",
      baseUrl: "https://example.test",
    };

    it("quotes the title Romanian-style in the subject and the body", () => {
      const msg = expiryReminderEmail(params);
      expect(msg.subject).toBe("Anunțul „Pachet de icoane” expiră astăzi");
      expect(msg.html).toContain("&bdquo;Pachet de icoane&rdquo;");
    });

    it("uses the identity's red and not the retired blue", () => {
      const msg = expiryReminderEmail(params);
      expect(msg.html).toContain("#9a2617");
      expect(msg.html).not.toContain("#0056D2");
    });

    it.each([
      ["UTC", "2026-12-22 23:30:00", "23 decembrie 2026"],
      ["Europe/Bucharest", "2026-12-22 23:30:00", "23 decembrie 2026"],
      ["America/New_York", "2026-12-22 02:00:00", "22 decembrie 2026"],
      ["UTC", "2026-12-22 22:30:00", "23 decembrie 2026"],
      ["UTC", "2026-12-22 21:30:00", "22 decembrie 2026"],
      ["UTC", "2026-07-22 21:30:00", "23 iulie 2026"],
    ])("on a server in %s, says the day on which %s UTC falls in Romania", (zone, expiresAt, day) => {
      vi.stubEnv("TZ", zone);
      const msg = expiryReminderEmail({ ...params, expiresAt });
      expect(msg.html).toContain(`<strong>${day}</strong>`);
      expect(msg.text).toContain(`va expira pe ${day}.`);
    });
  });
});
