import { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import * as bootstrap from 'bootstrap';
import './assets/style.css';
import ProductModal from './components/ProductModal';
import Pagination from './components/Pagination';

const API_BASE = import.meta.env.VITE_BASE_URL;
const API_PATH = import.meta.env.VITE_API_PATH;

const INITIAL_TEMPLATE_DATA = {
  id: '',
  title: '',
  category: '',
  origin_price: '',
  price: '',
  unit: '',
  description: '',
  content: '',
  is_enabled: false,
  imageUrl: '',
  imagesUrl: [],
};

function App() {
  // 表單狀態
  const [formData, setFromData] = useState({
    username: 'leotimjack@gmail.com',
    password: '',
  });
  // 登入狀態管理
  const [isAuth, setIsAuth] = useState(false);
  // 產品列表
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({});
  const [templateProduct, setTemplateProduct] = useState(INITIAL_TEMPLATE_DATA);
  const [modalType, setModalType] = useState('');

  const productModalRef = useRef(null);

  const handleFormChange = e => {
    const { name, value } = e.target;
    setFromData(preData => ({
      ...preData,
      [name]: value,
    }));
  };

  const handleModalInputChange = e => {
    const { name, value, checked, type } = e.target;
    setTemplateProduct(preData => ({
      ...preData,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleModalImageChange = (index, value) => {
    setTemplateProduct(pre => {
      const newImage = [...pre.imagesUrl];
      newImage[index] = value;
      return { ...pre, imagesUrl: newImage };
    });
  };

  const handleAddImage = () => {
    setTemplateProduct(pre => {
      const newImage = [...pre.imagesUrl, ''];
      return { ...pre, imagesUrl: newImage };
    });
  };

  const handleRemoveImage = () => {
    setTemplateProduct(pre => {
      const newImage = [...pre.imagesUrl];
      newImage.pop();
      return { ...pre, imagesUrl: newImage };
    });
  };

  const handleDeleteProduct = async id => {
    try {
      const res = await axios.delete(`${API_BASE}/v2/api/${API_PATH}/admin/product/${id}`);
      alert('刪除產品成功', res);
      getProducts();
      closeModal();
    } catch (error) {
      alert('刪除產品異常', error.response);
    }
  };

  const getProducts = async (page = 1) => {
    try {
      const res = await axios.get(`${API_BASE}/v2/api/${API_PATH}/admin/products?page=${page}`);
      setProducts(res.data.products);
      setPagination(res.data.pagination);
      console.log('取得品列表成功');
    } catch (error) {
      console.error('取得產品列表異常:', error.response);
    }
  };

  const handleSubmit = async e => {
    try {
      e.preventDefault();
      console.log('登入確認中...');
      const res = await axios.post(`${API_BASE}/v2/admin/signin`, formData);
      const { token, expired } = res.data;
      document.cookie = `hexToken=${token};expired=${new Date(expired)};`;
      axios.defaults.headers.common['Authorization'] = token;

      getProducts();
      setIsAuth(true);
    } catch (error) {
      setIsAuth(false);
      console.error('登入錯誤：', error.response);
    }
  };

  const updateProduct = async id => {
    let url = `${API_BASE}/v2/api/${API_PATH}/admin/product`;
    let method = 'post';

    if (modalType === 'edit') {
      url = `${API_BASE}/v2/api/${API_PATH}/admin/product/${id}`;
      method = 'put';
    }

    const product = {
      data: {
        ...templateProduct,
        origin_price: Number(templateProduct.origin_price),
        price: Number(templateProduct.price),
        is_enabled: templateProduct.is_enabled ? 1 : 0,
        imagesUrl: [...templateProduct.imagesUrl.filter(url => url !== '')],
      },
    };

    try {
      const res = await axios[method](url, product);
      console.log(res);
      getProducts();
      closeModal();
    } catch (error) {
      console.error(error.response);
    }
  };

  const uploadImage = async(e) => {
    const file = e.target.files?.[0]
    if (!file) {
      return alert('請選擇要上傳的圖片')
    }
    try {
      const formData = new FormData()
      formData.append('file-to-upload', file)
      const res = await axios.post(`${API_BASE}/v2/api/${API_PATH}/admin/upload`, formData)
      setTemplateProduct((pre) => ({
        ...pre,
        imageUrl: res.data.imageUrl
      }))
    } catch (error) {
      console.error(error.response)
    }
  }

  useEffect(() => {
    const token = document.cookie
      .split('; ')
      .find(row => row.startsWith('hexToken='))
      ?.split('=')[1];
    if (token) {
      axios.defaults.headers.common['Authorization'] = token;
    }

    productModalRef.current = new bootstrap.Modal('#productModal', {
      keyboard: false,
    });

    document.querySelector('#productModal').addEventListener('hide.bs.modal', () => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });

    const checkLogin = async () => {
      try {
        const res = await axios.post(`${API_BASE}/v2/api/user/check`);
        console.log(res.data);
        setIsAuth(true);
        getProducts();
      } catch (error) {
        console.error(error);
      }
    };

    checkLogin();
  }, []);

  const openModal = (type, product) => {
    setModalType(type);
    setTemplateProduct(pre => ({
      ...pre,
      ...product,
    }));
    productModalRef.current.show();
  };

  const closeModal = () => {
    setTemplateProduct(INITIAL_TEMPLATE_DATA);
    productModalRef.current.hide();
  };

  return (
    <>
      {!isAuth ? (
        <div className="container login">
          <h1>請先登入</h1>
          <form className="form-floating" onSubmit={handleSubmit}>
            <div className="form-floating mb-2">
              <input
                type="email"
                className="form-control"
                name="username"
                placeholder="username@gmail.com"
                value={FormData.username}
                onChange={handleFormChange}
              />
              <label htmlFor="username">Email address</label>
            </div>
            <div className="form-floating">
              <input
                type="password"
                className="form-control"
                name="password"
                placeholder="Password"
                value={FormData.password}
                onChange={handleFormChange}
              />
              <label htmlFor="password">Password</label>
            </div>
            <button type="submit" className="btn btn-success w-100 mt-3">
              Login
            </button>
          </form>
        </div>
      ) : (
        <div className="container">
          {/* 功能按鈕 */}
          <h2>產品列表</h2>
          <div className="text-end mt-4">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => openModal('create', INITIAL_TEMPLATE_DATA)}
            >
              建立新的產品
            </button>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>分類</th>
                <th>產品名稱</th>
                <th>原價</th>
                <th>售價</th>
                <th>是否啟用</th>
                <th>編輯</th>
              </tr>
            </thead>
            <tbody>
              {/* 將 product 逐一渲染到畫面上 */}
              {products.map(product => (
                <tr key={product.id}>
                  <td>{product.category}</td>
                  <td>{product.title}</td>
                  <td>{product.origin_price}</td>
                  <td>{product.price}</td>
                  <td className={`${product.is_enabled ? "text-success" : "text-secondary"}`}>
                    {product.is_enabled ? '啟用' : '未啟用'}
                  </td>
                  <td>
                    <div className="btn-group btn-group-sm" role="group" aria-label="Basic example">
                      <button
                        type="button"
                        className="btn btn-outline-dark"
                        onClick={() => openModal('edit', product)}
                      >
                        編輯
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={() => openModal('delete', product)}
                      >
                        刪除
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination pagination={pagination} onChangePage={getProducts}/>
        </div>
      )}
      <ProductModal
        handleAddImage={handleAddImage}
        handleDeleteProduct={handleDeleteProduct}
        handleModalImageChange={handleModalImageChange}
        handleModalInputChange={handleModalInputChange}
        handleRemoveImage={handleRemoveImage}
        modalType={modalType}
        templateProduct={templateProduct}
        closeModal={closeModal}
        updateProduct={updateProduct}
        uploadImage={uploadImage}
      />
    </>
  );
}

export default App;
