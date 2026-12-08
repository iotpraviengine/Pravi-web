<?php
/**
 * Plugin Name: SKV khóa ghi (ngày chuyển web)
 * Description: Chặn mọi thao tác GHI của người đã đăng nhập (sửa bài, sản phẩm, menu, cài đặt, tải ảnh) trong lúc chuyển sang web mới.
 *              Khách vẫn xem web và gửi form liên hệ bình thường. Gỡ: xóa tệp này.
 */
if (!defined('ABSPATH')) exit;

const SKV_KHOA_GHI_THONG_BAO = 'Web đang chuyển sang hệ thống mới: tạm khóa sửa nội dung. Mọi thay đổi lúc này sẽ không được lưu.';

// 1. Trang quản trị: mọi POST (lưu bài, sản phẩm, cài đặt, tải ảnh) bị từ chối. Ajax trừ heartbeat cũng bị chặn.
add_action('admin_init', function () {
    if (wp_doing_cron()) return;
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') return;
    if (wp_doing_ajax() && ($_POST['action'] ?? '') === 'heartbeat') return;
    wp_die(esc_html(SKV_KHOA_GHI_THONG_BAO), 'Đang chuyển web', ['response' => 503]);
}, 0);

// 2. REST API (trình soạn Gutenberg, WooCommerce admin): người đã đăng nhập chỉ được đọc.
add_filter('rest_pre_dispatch', function ($ket_qua, $server, $req) {
    if (!is_user_logged_in()) return $ket_qua; // form liên hệ của khách vẫn chạy
    if (in_array($req->get_method(), ['GET', 'HEAD', 'OPTIONS'], true)) return $ket_qua;
    return new WP_Error('skv_khoa_ghi', SKV_KHOA_GHI_THONG_BAO, ['status' => 503]);
}, 0, 3);

// 3. XML-RPC (ứng dụng di động) tắt hẳn.
add_filter('xmlrpc_enabled', '__return_false');

// 4. Thông báo đỏ trên mọi trang quản trị.
add_action('admin_notices', function () {
    echo '<div class="notice notice-error"><p><strong>' . esc_html(SKV_KHOA_GHI_THONG_BAO) . '</strong></p></div>';
});
