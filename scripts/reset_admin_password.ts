
import { Client } from 'pg';
import bcrypt from 'bcryptjs';

const config = {
    user: 'mpn_user',
    password: 'mpn_secure_2026!',
    host: 'localhost',
    port: 5433,
    database: 'mpn_conductor',
};

async function resetPassword() {
    const client = new Client(config);

    try {
        console.log('Connecting to database...');
        await client.connect();

        const email = 'jim@aeon.com';
        const password = 'JimmyAmy';

        console.log(`Generating new hash for user: ${email}`);
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(password, salt);

        console.log('Updating user record...');
        // We'll update if exists, or insert if missing (though update is safer for an existing user id)
        // Let's try UPDATE first.

        const updateResult = await client.query(
            `UPDATE users SET password_hash = $1 WHERE email = $2 RETURNING id, name, email`,
            [hash, email]
        );

        if (updateResult.rowCount === 0) {
            console.log('User not found. Inserting new Admin user...');
            const insertResult = await client.query(
                `INSERT INTO users (name, email, password_hash, role, is_approved) 
                 VALUES ($1, $2, $3, 'Administrator', TRUE) 
                 RETURNING id, name, email`,
                ['Jim McKenney', email, hash]
            );
            console.log('User created:', insertResult.rows[0]);
        } else {
            console.log('User password updated successfully:', updateResult.rows[0]);
        }

        // Also verify Tom just in case
        console.log('Verifying Tom User...');
        const tomCheck = await client.query('SELECT * FROM users WHERE email = $1', ['tom@aeon.com']);
        if (tomCheck.rowCount === 0) {
            const tomHash = await bcrypt.hash('TomJudy', 10);
            await client.query(
                `INSERT INTO users (name, email, password_hash, role, is_approved) 
                 VALUES ('Tom User', 'tom@aeon.com', $1, 'User', TRUE)`,
                [tomHash]
            );
            console.log('Tom User restored.');
        }

    } catch (err) {
        console.error('Error resetting password:', err);
    } finally {
        await client.end();
        console.log('Database connection closed.');
    }
}

resetPassword();
