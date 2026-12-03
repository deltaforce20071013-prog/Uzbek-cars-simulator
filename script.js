
async function startGame() {
    const loadingText = document.getElementById('loading-text');
    const progressBar = document.getElementById('progress-bar');
    const progressValue = document.getElementById('progress-value');
    const loading = document.getElementById('loading');
    const sceneElement = document.getElementById('scene');

    function progress(value, message) {
        progressBar.style.width = value + '%';
        progressValue.textContent = value + '%';
        loadingText.textContent = message;
    }

    try {
        progress(2, 'Three.js yuklanmoqda...');

        const THREE = await import(
            'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'
        );

        progress(10, 'GLTFLoader yuklanmoqda...');

        const { GLTFLoader } = await import(
            'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js'
        );

        progress(15, 'Kamera moduli yuklanmoqda...');

        const { OrbitControls } = await import(
            'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js'
        );

        progress(20, 'ZIP moduli yuklanmoqda...');

        const zipModule = await import(
            'https://esm.sh/jszip@3.10.1'
        );

        const JSZip = zipModule.default;

        progress(25, '3D sahna yaratilmoqda...');

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x9db5c9);

        const camera = new THREE.PerspectiveCamera(
            55,
            innerWidth / innerHeight,
            0.1,
            500
        );

        camera.position.set(7, 3.5, 8);

        const renderer = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: 'high-performance'
        });

        renderer.setSize(innerWidth, innerHeight);
        renderer.setPixelRatio(
            Math.min(devicePixelRatio, 1.5)
        );

        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;

        sceneElement.innerHTML = '';
        sceneElement.appendChild(renderer.domElement);

        const controls = new OrbitControls(
            camera,
            renderer.domElement
        );

        controls.target.set(0, 1, 0);
        controls.enableDamping = true;
        controls.minDistance = 3;
        controls.maxDistance = 30;

        // YORUG'LIK
        scene.add(
            new THREE.HemisphereLight(
                0xffffff,
                0x59616b,
                2
            )
        );

        const sun = new THREE.DirectionalLight(
            0xffffff,
            3
        );

        sun.position.set(30, 50, 25);
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        scene.add(sun);

        // SINOV MAYDONI
        const ground = new THREE.Mesh(
            new THREE.PlaneGeometry(100, 100),
            new THREE.MeshStandardMaterial({
                color: 0x42474c,
                roughness: 0.95
            })
        );

        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.02;
        ground.receiveShadow = true;
        scene.add(ground);

        progress(30, 'Cobalt ZIP fayli yuklanmoqda...');

        const zipURL =
            './assets/cars/cobalt/cobalt_model.zip';

        const response = await fetch(zipURL);

        if (!response.ok) {
            throw new Error(
                'ZIP yuklanmadi. HTTP: ' + response.status
            );
        }

        progress(35, 'ZIP fayli o‘qilmoqda...');

        const zipBuffer = await response.arrayBuffer();

        progress(45, 'Cobalt arxivi ochilmoqda...');

        const zip = await JSZip.loadAsync(zipBuffer);

        const modelFile = Object.values(zip.files).find(
            file =>
                !file.dir &&
                file.name.toLowerCase().endsWith('.glb')
        );

        if (!modelFile) {
            throw new Error('Arxiv ichida GLB topilmadi.');
        }

        progress(55, 'GLB fayli ajratilmoqda...');

        const modelBuffer =
            await modelFile.async('arraybuffer');

        progress(65, 'Cobalt 3D modeli qayta ishlanmoqda...');

        const loader = new GLTFLoader();

        const gltf = await new Promise((resolve, reject) => {
            loader.parse(
                modelBuffer,
                '',
                resolve,
                reject
            );
        });

        progress(85, 'Cobalt sahnaga joylashtirilmoqda...');

        const car = gltf.scene;

        const box = new THREE.Box3().setFromObject(car);
        const size = new THREE.Vector3();

        box.getSize(size);

        const horizontalSize = Math.max(size.x, size.z);

        if (!horizontalSize) {
            throw new Error('Model o‘lchami noto‘g‘ri.');
        }

        car.scale.setScalar(4.5 / horizontalSize);

        car.updateMatrixWorld(true);

        const finalBox = new THREE.Box3().setFromObject(car);
        const center = new THREE.Vector3();

        finalBox.getCenter(center);

        car.position.x -= center.x;
        car.position.z -= center.z;
        car.position.y -= finalBox.min.y;

        car.traverse(object => {
            if (object.isMesh) {
                object.castShadow = true;
                object.receiveShadow = true;
            }
        });

        scene.add(car);

        controls.target.set(0, 1, 0);
        camera.position.set(7, 3.5, 8);
        controls.update();

        progress(100, 'Cobalt tayyor!');

        function animate() {
            requestAnimationFrame(animate);
            controls.update();
            renderer.render(scene, camera);
        }

        animate();

        window.addEventListener('resize', () => {
            camera.aspect = innerWidth / innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(innerWidth, innerHeight);
        });

        setTimeout(() => {
            loading.style.display = 'none';
        }, 700);

    } catch (error) {
        console.error('SIMULATOR ERROR:', error);

        loadingText.textContent =
            'XATOLIK: ' + error.message;

        progressValue.textContent = 'XATO';
        progressBar.style.width = '100%';
    }
}

startGame();
