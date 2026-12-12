# KNN Iris Lab: Klasifikasi Bunga Iris dengan K-Nearest Neighbors

Tugas Akhir 10 (TA-10) mata kuliah Pembelajaran Mesin, Teknik Informatika, Universitas Bale Bandung.

**Penulis:** Muhammad Emil Mushthopa (NIM 301240032, Kelas B)

**Demo aplikasi:** [LINK DEPLOY]

## Ringkasan

Proyek ini membangun model KNN untuk mengklasifikasikan tiga spesies bunga Iris (Setosa, Versicolor, Virginica) dari empat ukuran fisik bunga. Selain notebook analisis, proyek ini memiliki aplikasi web statis untuk mensimulasikan prediksi bunga baru dan melihat pengaruh nilai K secara langsung.

| Item | Keterangan |
|---|---|
| Dataset | [Iris, UCI ML Repository](https://archive.ics.uci.edu/dataset/53/iris), 150 sampel, 4 fitur, 3 kelas |
| Split | 80% latih (120) / 20% uji (30), stratified, `random_state=42` |
| Praproses | `StandardScaler`, dilatih hanya pada data latih (tanpa data leakage) |
| Jarak | Euclidean |
| K baseline | 5, akurasi 93,33% |
| K optimal | 9, akurasi 96,67%, macro F1 0,967 |

## Hasil

![Error rate vs K](images/03_k_vs_error.png)

![Confusion matrix](images/04_confusion_matrix.png)

Satu dari 30 data uji salah klasifikasi (Virginica diprediksi Versicolor). Setosa terklasifikasi sempurna.

## Struktur folder

```
ta10-knn-iris/
├── data/iris.csv                  # dataset
├── notebooks/ta10_knn_iris.ipynb  # load data, EDA, split, scaling, cari K, evaluasi, prediksi
├── models/knn_iris.joblib         # model dan scaler hasil pelatihan
├── images/                        # grafik hasil notebook
├── docs/                          # aplikasi web (HTML/CSS/JS statis)
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   └── model.js                   # data latih + parameter scaler + K, diekspor dari notebook
├── report/                        # laporan
└── requirements.txt
```

## Menjalankan notebook

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate | Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

Buka `notebooks/ta10_knn_iris.ipynb` di VS Code atau Jupyter, pilih kernel `.venv`, lalu **Run All**.
Sel terakhir mengekspor `docs/model.js` yang dipakai aplikasi web.

## Menjalankan aplikasi web

```bash
python -m http.server 8000 -d docs
```

Buka `http://localhost:8000`. Aplikasi memuat font dan Chart.js dari CDN, jadi butuh koneksi internet.

Fitur aplikasi:
- Slider ukuran bunga baru dan 4 contoh siap pakai
- Slider K (1–40) dengan penjelasan overfitting dan underfitting
- Hasil prediksi, probabilitas voting, dan tabel tetangga terdekat
- Peta sebaran data latih 2D dengan garis ke tetangga (sumbu bisa diganti)
- Kurva error rate vs K dan confusion matrix
- Dark mode otomatis

KNN di aplikasi dihitung ulang di browser dengan data latih, parameter standardisasi, dan K yang sama dengan notebook, sehingga hasilnya identik.

## Deploy

Aplikasi dipublikasikan lewat GitHub Pages dari folder `/docs` pada branch `main`.

## Teknologi

Python, pandas, NumPy, scikit-learn, Matplotlib, Seaborn, Jupyter. Aplikasi web memakai HTML, CSS, JavaScript, dan Chart.js.

## Referensi

- Cover, T., & Hart, P. (1967). Nearest neighbor pattern classification. *IEEE Transactions on Information Theory*, 13(1), 21–27.
- Fisher, R. A. (1936). The use of multiple measurements in taxonomic problems. *Annals of Eugenics*, 7(2), 179–188.
- Pedregosa, F., et al. (2011). Scikit-learn: Machine learning in Python. *JMLR*, 12, 2825–2830.