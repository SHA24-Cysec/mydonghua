---
date : '{{ .Date }}'

# Tanggal update terisi otomatis dari commit git terakhir berkas ini.
# Isi baris di bawah hanya bila ingin menimpanya secara manual.
# updated : '2026-11-12T09:00:00+07:00'
draft : false
title : 'Download Batch {{ replace .File.ContentBaseName "-" " " | title }} Subtitle Indonesia'
studio :
    - ''
season : ''
genre :
    - ''
type : 'Donghua'
status : 'Completed'
sub : 'Anichin'
durasi : ' Menit'

# Teks jumlah episode yang tampil untuk pengunjung.
episode : ' Episode'

# episodeCount bersifat opsional dan hanya dipakai untuk JSON-LD/SEO.
# - Jika `episode` hanya memiliki satu angka, field ini boleh tidak diisi.
#   Contoh: episode : '12 Episode' akan terbaca otomatis sebagai 12.
# - Jika `episode` memiliki lebih dari satu angka, isi jumlah totalnya.
#   Contoh: episode : '11 Episode + 4 Spesial' -> episodeCount : 15.
# - Jika jumlah episode belum diketahui, gunakan episode : 'Belum diketahui'
#   dan biarkan episodeCount tetap dikomentari.
# - Rentang batch seperti Episode 1-20 ditulis pada downloadGroups, bukan di sini.
# episodeCount : 15

# password bersifat opsional, dipakai jika arsip batch dikunci.
# - Isi persis seperti yang tertulis di sumber, termasuk huruf besar/kecil.
#   Contoh: password : 'kf'
# - Kotak password otomatis muncul di atas daftar batch saat field ini terisi.
# - Jika arsip tidak dikunci, biarkan baris ini tetap dikomentari.
# password : ''

# Penulisan tanggal 'bulan tanggal, tahun'
release : ''
# Rating 1-10
rating : 

# Jika ada Season selanjutnya, hilangkan komentar
# linkSeasonSelanjutnya : ''
# judulSeasonSelanjutnya : ''

# Jika ada Season sebelumnya, hilangkan komentar
# linkSeasonSebelumnya : ''
# judulSeasonSebelumnya : ''

# Gambar width: 200, height : 300
thumbnail : /img/post/
image : /img/post/

alt : '{{ replace .File.ContentBaseName "-" " " | title }}'
url: '{{ .BaseFileName }}'
layout : postingan-donghua
sinopsis : ''
deskripsi : 'Download Batch {{ replace .File.ContentBaseName "-" " " | title }} Subtitle Indonesia'
keywords : 'Download Batch {{ replace .File.ContentBaseName "-" " " | title }} Subtitle Indonesia'

# Field button diisi nama tempat file di-hosting (contoh: MediaFire, Google Drive, PixelDrain).
# Jika link belum ada, isi button dengan 'Belum Tersedia'.

downloadGroups:
  
  # Batch 1
  - title: '{{ replace .File.ContentBaseName "-" " " | title }} Batch Subtitle Indonesia'
    
    downloads:
    
    - quality: '360p'
      link: ''
      button: 'Belum Tersedia'
      size: ''
    
    - quality: '480p'
      link: ''
      button: 'Belum Tersedia'
      size: ''
    
    - quality: '720p'
      link: ''
      button: 'Belum Tersedia'
      size: ''
    
    - quality: '1080p'
      link: ''
      button: 'Belum Tersedia'
      size: ''
    
    - quality: '4K'
      link: ''
      button: 'Belum Tersedia'
      size: ''
---