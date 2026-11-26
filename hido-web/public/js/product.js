
document.addEventListener('DOMContentLoaded', () => {

  // 1. Lấy dữ liệu biến thể từ giao diện EJS

  const selector = document.getElementById(
    'variantSelector'
  );

  if (!selector) return;

  const variants = JSON.parse(
    selector.dataset.variants
  );


  // 2. Lấy các thành phần giao diện

  const size = document.getElementById('productSize');

  const color = document.getElementById('productColor');

  const price = document.getElementById('productPrice');

  const sku = document.getElementById('productSku');

  const stock = document.getElementById('stockMessage');

  const quantity = document.getElementById('productQuantity');

  const variantId = document.getElementById('variantId');

  const subtotal = document.getElementById('productSubtotal');

  const originalPrice = price.textContent.trim();

  let selectedVariant = null;


  // 3. Định dạng tiền Việt Nam

  function formatMoney(value) {

    return Number(value).toLocaleString('vi-VN') + 'đ';

  }


  // 4. Đặt lại thông tin biến thể

  function resetVariant() {

    selectedVariant = null;

    variantId.value = '';

    price.textContent = originalPrice;

    sku.textContent = 'Chưa chọn';

    quantity.value = 1;

    quantity.disabled = true;

    quantity.removeAttribute('max');

    subtotal.textContent = '---';

    stock.className = 'alert alert-secondary';

    stock.textContent =
      'Vui lòng chọn kích thước và màu sắc.';

  }


  // 5. Xử lý khi chọn kích thước

  size.addEventListener('change', () => {

    resetVariant();

    color.replaceChildren(
      new Option('-- Chọn màu sắc --', '')
    );

    color.disabled = true;

    if (!size.value) return;

    const matching = variants.filter(
      v => v.size === size.value
    );

    const colors = [
      ...new Set(matching.map(v => v.color))
    ];

    colors.forEach(c => {

      color.add(new Option(c, c));

    });

    color.disabled = colors.length === 0;

    // Nếu chỉ có một màu thì tự động chọn

    if (colors.length === 1) {

      color.value = colors[0];

      updateVariant();

    }

  });


  // 6. Xử lý khi chọn màu sắc

  color.addEventListener('change', updateVariant);


  // 7. Tìm biến thể phù hợp

  function updateVariant() {

    resetVariant();

    if (!size.value || !color.value) return;

    selectedVariant = variants.find(
      v => v.size === size.value
        && v.color === color.value
    );

    if (!selectedVariant) {

      stock.className = 'alert alert-danger';

      stock.textContent = 'Biến thể không tồn tại.';

      return;

    }

    const available = Number(
      selectedVariant.available_stock
    );

    variantId.value = selectedVariant.id;

    price.textContent = formatMoney(
      selectedVariant.price
    );

    sku.textContent = selectedVariant.sku;


    // Trường hợp hết hàng

    if (available <= 0) {

      stock.className = 'alert alert-danger';

      stock.textContent = 'Biến thể này đã hết hàng.';

      return;

    }


    // Trường hợp còn hàng

    stock.className = 'alert alert-success';

    stock.textContent =
      'Còn ' + available + ' sản phẩm có thể bán.';

    quantity.disabled = false;

    quantity.max = available;

    quantity.value = 1;

    updateSubtotal();

  }


  // 8. Tính tổng tiền tạm tính

  function updateSubtotal() {

    if (!selectedVariant) return;

    const available = Number(
      selectedVariant.available_stock
    );

    if (available <= 0) return;

    let qty = Number(quantity.value);

    if (!Number.isInteger(qty) || qty < 1) {

      qty = 1;

    }

    if (qty > available) {

      qty = available;

    }

    quantity.value = qty;

    subtotal.textContent = formatMoney(
      qty * Number(selectedVariant.price)
    );

  }


  // 9. Khi thay đổi số lượng

  quantity.addEventListener(
    'change',
    updateSubtotal
  );


  // 10. Khởi tạo giao diện

  resetVariant();

});
