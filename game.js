class MainScene extends Phaser.Scene {
    constructor() {
        super('MainScene');
    }

    preload() {
    }

    create() {
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        this.gameOver = false;
        this.score = 0;
        this.ammo = 30;
        this.currentWeapon = 'pistol';
        this.baseEnemySpeed = 100;
        this.baseSpawnDelay = 2000;
        this.enemySpeed = this.baseEnemySpeed;
        this.spawnDelay = this.baseSpawnDelay;
        this.recoilOffset = { x: 0, y: 0 };

        this.createGridBackground(width, height);
        this.createPlayer(width, height);
        this.createControls();
        this.createBullets();
        this.createEnemies();
        this.createParticles();
        this.createUI();
        this.setupShooting();
        this.setupWeaponSwitch();
        this.setupEnemySpawner();
    }

    createGridBackground(width, height) {
        const graphics = this.add.graphics();
        graphics.lineStyle(1, 0x444444, 1);
        const gridSize = 50;
        
        for (let x = 0; x <= width; x += gridSize) {
            graphics.moveTo(x, 0);
            graphics.lineTo(x, height);
        }
        
        for (let y = 0; y <= height; y += gridSize) {
            graphics.moveTo(0, y);
            graphics.lineTo(width, y);
        }
        
        graphics.strokePath();
    }

    createPlayer(width, height) {
        this.player = this.add.rectangle(
            width / 2,
            height / 2,
            40,
            40,
            0x00ff00
        );
        this.player.setStrokeStyle(2, 0x00aa00);
        this.playerSpeed = 300;
    }

    createControls() {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });
    }

    createBullets() {
        this.bullets = this.add.group();
        this.bulletSpeed = 600;
    }

    createEnemies() {
        this.enemies = this.add.group();
    }

    createParticles() {
        this.particles = this.add.group();
    }

    createExplosion(x, y) {
        const particleCount = 12;
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 / particleCount) * i;
            const speed = Phaser.Math.Between(100, 200);
            const particle = this.add.rectangle(x, y, 6, 6, 0xff4444);
            
            particle.velocityX = Math.cos(angle) * speed;
            particle.velocityY = Math.sin(angle) * speed;
            particle.life = 1.0;
            particle.decay = Phaser.Math.FloatBetween(0.02, 0.04);
            
            this.particles.add(particle);
        }
    }

    createUI() {
        this.scoreText = this.add.text(20, 20, '分数: 0', {
            fontSize: '24px',
            color: '#ffffff',
            fontFamily: 'Arial'
        });

        this.ammoText = this.add.text(680, 20, '剩余子弹: 30', {
            fontSize: '24px',
            color: '#ffffff',
            fontFamily: 'Arial'
        });

        this.weaponText = this.add.text(400, 20, '武器: 手枪', {
            fontSize: '24px',
            color: '#ffff00',
            fontFamily: 'Arial'
        }).setOrigin(0.5);

        this.gameOverText = this.add.text(400, 300, 'Game Over', {
            fontSize: '64px',
            color: '#ff0000',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5).setVisible(false);

        this.restartText = this.add.text(400, 380, '点击鼠标重新开始', {
            fontSize: '24px',
            color: '#ffffff',
            fontFamily: 'Arial'
        }).setOrigin(0.5).setVisible(false);
    }

    setupShooting() {
        this.input.on('pointerdown', (pointer) => {
            if (this.gameOver) {
                this.restartGame();
                return;
            }

            if (this.ammo > 0) {
                this.shoot(pointer);
                this.applyRecoil();
                
                if (this.currentWeapon === 'pistol') {
                    this.ammo--;
                } else if (this.currentWeapon === 'shotgun') {
                    this.ammo -= 5;
                }
                
                this.ammoText.setText(`剩余子弹: ${this.ammo}`);
            }
        });
    }

    setupWeaponSwitch() {
        this.input.keyboard.on('keydown-ONE', () => {
            this.currentWeapon = 'pistol';
            this.weaponText.setText('武器: 手枪');
        });

        this.input.keyboard.on('keydown-TWO', () => {
            this.currentWeapon = 'shotgun';
            this.weaponText.setText('武器: 散弹枪');
        });
    }

    shoot(pointer) {
        const angle = Phaser.Math.Angle.Between(
            this.player.x,
            this.player.y,
            pointer.x,
            pointer.y
        );

        if (this.currentWeapon === 'pistol') {
            this.createBullet(this.player.x, this.player.y, angle);
        } else if (this.currentWeapon === 'shotgun') {
            const spreadAngle = 0.3;
            const bulletCount = 5;
            
            for (let i = 0; i < bulletCount; i++) {
                const bulletAngle = angle - spreadAngle + (spreadAngle * 2 / (bulletCount - 1)) * i;
                this.createBullet(this.player.x, this.player.y, bulletAngle);
            }
        }
    }

    createBullet(x, y, angle) {
        const bullet = this.add.circle(x, y, 5, 0xffff00);
        bullet.velocityX = Math.cos(angle) * this.bulletSpeed;
        bullet.velocityY = Math.sin(angle) * this.bulletSpeed;
        this.bullets.add(bullet);
    }

    applyRecoil() {
        const recoilStrength = this.currentWeapon === 'shotgun' ? 8 : 4;
        const recoilAngle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        
        this.recoilOffset.x = Math.cos(recoilAngle) * recoilStrength;
        this.recoilOffset.y = Math.sin(recoilAngle) * recoilStrength;
        
        this.tweens.add({
            targets: this.recoilOffset,
            x: 0,
            y: 0,
            duration: 100,
            ease: 'Power2'
        });
    }

    setupEnemySpawner() {
        this.enemySpawnEvent = this.time.addEvent({
            delay: this.spawnDelay,
            callback: this.spawnEnemy,
            callbackScope: this,
            loop: true
        });
    }

    updateDifficulty() {
        const difficultyMultiplier = 1 + (this.score * 0.05);
        this.enemySpeed = this.baseEnemySpeed * difficultyMultiplier;
        
        const newSpawnDelay = Math.max(500, this.baseSpawnDelay / difficultyMultiplier);
        
        if (newSpawnDelay !== this.spawnDelay) {
            this.spawnDelay = newSpawnDelay;
            this.enemySpawnEvent.delay = this.spawnDelay;
        }
    }

    spawnEnemy() {
        if (this.gameOver) return;

        const width = this.cameras.main.width;
        const height = this.cameras.main.height;
        const side = Phaser.Math.Between(0, 3);
        let x, y;

        switch (side) {
            case 0:
                x = Phaser.Math.Between(0, width);
                y = -20;
                break;
            case 1:
                x = width + 20;
                y = Phaser.Math.Between(0, height);
                break;
            case 2:
                x = Phaser.Math.Between(0, width);
                y = height + 20;
                break;
            case 3:
                x = -20;
                y = Phaser.Math.Between(0, height);
                break;
        }

        const enemy = this.add.circle(x, y, 15, 0xff0000);
        this.enemies.add(enemy);
    }

    update(time, delta) {
        if (this.gameOver) return;

        this.updatePlayer(delta);
        this.updateBullets(delta);
        this.updateEnemies(delta);
        this.updateParticles(delta);
        this.checkCollisions();
        this.updateDifficulty();
    }

    updatePlayer(delta) {
        const velocity = this.playerSpeed * (delta / 1000);
        
        if (this.wasd.left.isDown || this.cursors.left.isDown) {
            this.player.x -= velocity;
        }
        if (this.wasd.right.isDown || this.cursors.right.isDown) {
            this.player.x += velocity;
        }
        if (this.wasd.up.isDown || this.cursors.up.isDown) {
            this.player.y -= velocity;
        }
        if (this.wasd.down.isDown || this.cursors.down.isDown) {
            this.player.y += velocity;
        }
        
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;
        const playerHalfSize = 20;
        
        this.player.x = Phaser.Math.Clamp(
            this.player.x,
            playerHalfSize,
            width - playerHalfSize
        );
        this.player.y = Phaser.Math.Clamp(
            this.player.y,
            playerHalfSize,
            height - playerHalfSize
        );

        this.cameras.main.shake(50, 0.005 * Math.abs(this.recoilOffset.x) + 0.005 * Math.abs(this.recoilOffset.y));
    }

    updateBullets(delta) {
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        this.bullets.children.each((bullet) => {
            bullet.x += bullet.velocityX * (delta / 1000);
            bullet.y += bullet.velocityY * (delta / 1000);

            if (bullet.x < -10 || bullet.x > width + 10 ||
                bullet.y < -10 || bullet.y > height + 10) {
                bullet.destroy();
            }
        });
    }

    updateEnemies(delta) {
        this.enemies.children.each((enemy) => {
            const angle = Phaser.Math.Angle.Between(
                enemy.x,
                enemy.y,
                this.player.x,
                this.player.y
            );

            enemy.x += Math.cos(angle) * this.enemySpeed * (delta / 1000);
            enemy.y += Math.sin(angle) * this.enemySpeed * (delta / 1000);
        });
    }

    updateParticles(delta) {
        this.particles.children.each((particle) => {
            particle.x += particle.velocityX * (delta / 1000);
            particle.y += particle.velocityY * (delta / 1000);
            particle.life -= particle.decay;
            particle.alpha = particle.life;

            if (particle.life <= 0) {
                particle.destroy();
            }
        });
    }

    checkCollisions() {
        this.bullets.children.each((bullet) => {
            this.enemies.children.each((enemy) => {
                const distance = Phaser.Math.Distance.Between(
                    bullet.x,
                    bullet.y,
                    enemy.x,
                    enemy.y
                );

                if (distance < 20) {
                    bullet.destroy();
                    enemy.destroy();
                    this.createExplosion(enemy.x, enemy.y);
                    this.score++;
                    this.scoreText.setText(`分数: ${this.score}`);
                }
            });
        });

        this.enemies.children.each((enemy) => {
            const distance = Phaser.Math.Distance.Between(
                enemy.x,
                enemy.y,
                this.player.x,
                this.player.y
            );

            if (distance < 35) {
                this.endGame();
            }
        });
    }

    endGame() {
        this.gameOver = true;
        this.gameOverText.setVisible(true);
        this.restartText.setVisible(true);
    }

    restartGame() {
        this.gameOver = false;
        this.score = 0;
        this.ammo = 30;
        this.currentWeapon = 'pistol';
        this.enemySpeed = this.baseEnemySpeed;
        this.spawnDelay = this.baseSpawnDelay;
        
        this.scoreText.setText('分数: 0');
        this.ammoText.setText('剩余子弹: 30');
        this.weaponText.setText('武器: 手枪');
        this.gameOverText.setVisible(false);
        this.restartText.setVisible(false);

        this.bullets.clear(true, true);
        this.enemies.clear(true, true);
        this.particles.clear(true, true);

        this.enemySpawnEvent.delay = this.spawnDelay;

        this.player.x = this.cameras.main.width / 2;
        this.player.y = this.cameras.main.height / 2;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2a2a2a',
    parent: 'game-container',
    scene: MainScene
};

const game = new Phaser.Game(config);