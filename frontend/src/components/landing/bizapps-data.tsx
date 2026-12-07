import type { LucideIcon } from "lucide-react"
import {
  Boxes,
  Building2,
  CalendarCheck,
  CalendarDays,
  FileSignature,
  Headphones,
  ShoppingCart,
  Users,
  Wallet,
} from "lucide-react"

type Copy = { vi: string; en: string }

export type BizAppCard = {
  kind: string
  name: Copy
  description: Copy
  icon: LucideIcon
  color: string
}

export const BIZ_APPS: BizAppCard[] = [
  {
    kind: "crm",
    name: { vi: "CRM-lite", en: "CRM Lite" },
    description: {
      vi: "Lead, khách hàng tiềm năng và pipeline bán hàng.",
      en: "Leads, prospects and the sales pipeline.",
    },
    icon: Users,
    color: "#38BDF8",
  },
  {
    kind: "booking",
    name: { vi: "Đặt lịch hẹn", en: "Booking" },
    description: {
      vi: "Đặt lịch, duyệt và nhắc hẹn khách hàng.",
      en: "Appointment booking, approval and reminders.",
    },
    icon: CalendarDays,
    color: "#A78BFA",
  },
  {
    kind: "leave-request",
    name: { vi: "Đơn xin nghỉ phép", en: "Leave Request" },
    description: {
      vi: "Gửi đơn, duyệt 1 cấp và báo cáo theo phòng ban.",
      en: "Submit, one-level approval and reports by department.",
    },
    icon: CalendarCheck,
    color: "#34D399",
  },
  {
    kind: "expense-claim",
    name: { vi: "Đề nghị thanh toán/hoàn ứng", en: "Expense Claim" },
    description: {
      vi: "Chi phí, hoàn ứng và công tác phí có bước duyệt.",
      en: "Expenses, reimbursements and travel claims, with approval.",
    },
    icon: Wallet,
    color: "#FBBF24",
  },
  {
    kind: "purchase-request",
    name: { vi: "Đề nghị mua sắm", en: "Purchase Request" },
    description: {
      vi: "Mua vật tư, thiết bị hoặc dịch vụ có bước duyệt.",
      en: "Purchase materials, equipment or services, with approval.",
    },
    icon: ShoppingCart,
    color: "#FB7185",
  },
  {
    kind: "asset-register",
    name: { vi: "Sổ quản lý tài sản", en: "Asset Register" },
    description: {
      vi: "Tài sản, thiết bị và người đang sử dụng.",
      en: "Assets, equipment and who is using them.",
    },
    icon: Boxes,
    color: "#2DD4BF",
  },
  {
    kind: "vendor-register",
    name: { vi: "Danh bạ nhà cung cấp", en: "Vendor Register" },
    description: {
      vi: "Nhà cung cấp, đối tác và thông tin hợp đồng.",
      en: "Vendors, partners and contract details.",
    },
    icon: Building2,
    color: "#A3E635",
  },
  {
    kind: "service-desk",
    name: { vi: "Yêu cầu hỗ trợ nội bộ", en: "Internal Service Desk" },
    description: {
      vi: "Ticket cho IT, hành chính, nhân sự và cơ sở vật chất.",
      en: "Tickets for IT, admin, HR and facilities.",
    },
    icon: Headphones,
    color: "#E879F9",
  },
  {
    kind: "signature-request",
    name: { vi: "Yêu cầu ký số", en: "Signature Request" },
    description: {
      vi: "Trình ký, duyệt và ký số tài liệu điện tử.",
      en: "Submit for signature, approve and sign documents electronically.",
    },
    icon: FileSignature,
    color: "#818CF8",
  },
]
