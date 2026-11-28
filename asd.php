<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Document</title>
</head>
<body>
    <form action="asd.php" method="POST">
        <input type="text" name="password" placeholder="Type something...">
        <button value="submit">Click Me</button>
    </form>
</body>
</html>
<?php

$password = $_POST['password'];

$hashpassword = password_hash($password, PASSWORD_DEFAULT);

echo $hashpassword;


?>