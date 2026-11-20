import config from "@payload-config";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { getPayload } from "payload";

import { TrangBaiViet } from "@/components/mau-trang/TrangBaiViet";
import { TrangChuyenMuc } from "@/components/mau-trang/TrangChuyenMuc";
import { TrangCongTrinh } from "@/components/mau-trang/TrangCongTrinh";
import { TrangNhomSanPham } from "@/components/mau-trang/TrangNhomSanPham";
import { TrangSanPham } from "@/components/mau-trang/TrangSanPham";
import { TrangThuong } from "@/components/mau-trang/TrangThuong";
import { TRUONG_NOI_BO } from "@/lib/layTrang";

/**
 * /xem-truoc/?bo=<collection>&id=<mã> (T075) — bản NHÁP mới nhất dựng bằng đúng mẫu trang công khai, chỉ cho người đã đăng
 * nhập trang quản trị, đọc với quyền của chính người đó (overrideAccess: false). Không cho Google lập chỉ mục, không đệm.
 * Khách chưa đăng nhập chỉ thấy lời nhắc đăng nhập — không lộ nội dung nháp.
 */
export const metadata: Metadata = {
  title: "Xem trước bản nháp",
  robots: { index: false, follow: false },
  other: { "skv:id": "tuyen-co-dinh:xem-truoc" },
};

export const instant = false;

const BO = ["san-pham", "nhom-san-pham", "bai-viet", "chuyen-muc", "trang", "cong-trinh"] as const;
type Bo = (typeof BO)[number];

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function Nhac({ chu }: { chu: string }) {
  return (
    <main className="container section-sm">
      <h1 className="headline">Xem trước bản nháp</h1>
      <p className="lead" style={{ marginTop: 12 }}>
        {chu}
      </p>
      <p style={{ marginTop: 16 }}>
        <Link href="/admin/">Mở trang quản trị</Link>
      </p>
    </main>
  );
}

export default async function XemTruoc({ searchParams }: Props) {
  const sp = await searchParams;
  const bo = typeof sp.bo === "string" && (BO as readonly string[]).includes(sp.bo) ? (sp.bo as Bo) : null;
  const id = typeof sp.id === "string" && /^\d+$/.test(sp.id) ? Number(sp.id) : null;
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });
  if (!user) return <Nhac chu="Chỉ nhân viên đã đăng nhập trang quản trị mới xem được bản nháp." />;
  if (!bo || id === null) return <Nhac chu="Đường dẫn xem trước thiếu loại nội dung hoặc mã." />;
  const ban = (await payload.findByID({ collection: bo, id, draft: true, depth: 1, overrideAccess: false, user, disableErrors: true })) as Record<string, unknown> | null;
  if (!ban) return <Nhac chu="Không tìm thấy bản nháp (đã xóa, hoặc bạn không có quyền xem)." />;
  if (!ban.slug) return <Nhac chu="Bản nháp chưa có Đường dẫn. Điền ô Đường dẫn (hoặc để hệ thống tự tạo từ tên) rồi bấm Lưu bản nháp, sau đó xem trước lại." />;
  const doc: Record<string, unknown> = { ...ban };
  for (const t of TRUONG_NOI_BO) delete doc[t];

  const mau =
    bo === "san-pham" ? (
      <TrangSanPham doc={doc} />
    ) : bo === "nhom-san-pham" ? (
      <TrangNhomSanPham doc={doc} />
    ) : bo === "bai-viet" ? (
      <TrangBaiViet doc={doc} />
    ) : bo === "chuyen-muc" ? (
      <TrangChuyenMuc doc={doc} />
    ) : bo === "trang" ? (
      <TrangThuong doc={doc} />
    ) : (
      <TrangCongTrinh doc={doc} />
    );
  return (
    <>
      <div role="status" style={{ background: "#7a4b00", color: "#fff", padding: "10px 16px", fontWeight: 600 }}>
        Bản xem trước — {ban._status === "draft" ? "bản nháp chưa xuất bản" : "bản đã xuất bản"}. Khách không thấy trang này.{" "}
        <a href={`/admin/collections/${bo}/${id}`} style={{ color: "#fff", textDecoration: "underline" }}>
          Quay lại sửa
        </a>
      </div>
      {mau}
    </>
  );
}
