const express= require('express');
const app = express();

const userModel=require("./models/user");
const postModel=require("./models/post"); 
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt=require('jsonwebtoken');


const PORT =3002;

app.set("view engine", "ejs");
app.use(express.json());
app.use(express.urlencoded({extended:true}));
app.use(cookieParser());

app.get('/register',(req, res)=>{
    res.render('index');
});

app.get('/',(req, res)=>{
    res.render('home');
});


app.get('/login' ,(req, res)=>{
    res.render('login');
})

//profile
app.get('/profile', isLoggedIn, async (req, res)=>{
  const user=await userModel.findOne({email:req.user.email}).populate('posts');
  console.log(user);
  res.render('profile' ,{user});
});


//like 
app.get('/like/:id', isLoggedIn, async (req, res)=>{
  const post=await postModel.findOne({_id: req.params.id}).populate('user');
 if(post.likes.indexOf(req.user.userid) === -1){
    post.likes.push(req.user.userid);
 }
 else{
  post.likes.splice(post.likes.indexOf(req.user.userid),1);
  } 
 await post.save();
  res.redirect('/profile', );
});

//edit
app.get('/edit/:id', isLoggedIn, async (req, res)=>{
  const post=await postModel.findOne({_id: req.params.id}).populate('user');

  res.render('edit' ,{post});
});


//update post
app.post('/update/:id', isLoggedIn, async (req, res)=>{
  const post=await postModel.findOneAndUpdate({_id: req.params.id} ,{content:req.body.content});

  res.redirect('/profile');
});



app.post('/post', isLoggedIn, async (req, res)=>{
  const user=await userModel.findOne({email:req.user.email});
  const {content}= req.body;
   const post =await postModel.create({
    user:user._id,                        
    content
  });
  user.posts.push(post._id); 
  await user.save();
  res.redirect('/profile');

});


app.post('/register', async (req, res) => {
  try {
    const { username, name, age, email, password } = req.body;

    const existingUser = await userModel.findOne({ email });
    if (existingUser) return res.status(400).send("User already exists");

    const hashedPassword = await bcrypt.hash(password, 10); // simpler and modern
    const user = await userModel.create({
      username,
      email,
      name,
      age,
      password: hashedPassword
    });

    const token = jwt.sign({ email: user.email, userid: user._id }, "secretkey");
    res.cookie("token", token);
    // res.send("User registered successfully");
    res.render('login');
  } catch (error) {
    console.error(error);
    res.status(500).send("Internal server error");
  }
});


app.post('/login', async (req, res)=>{

    const {email, password}= req.body;
    const user= await userModel.findOne({email});
    if(!user){
        return res.status(400).send("User not found");
    }
    bcrypt.compare(password, user.password, function(err, result){
        if(result){
          
          const token = jwt.sign({ email: user.email, userid: user._id }, "secretkey");
          res.cookie("token", token);
          res.status(200).redirect('/profile');
        }else{
          res.redirect('/login');
        }})
});



//logout
app.get('/logout',(req, res)=>{
  res.cookie('token',"");
  res.redirect('/login');
});




//Protected Route
//we get this while login


function isLoggedIn(req, res, next){
  if(req.cookies.token===""){
    return res.redirect('/login');
  }
  else{
     const data=jwt.verify(req.cookies.token, "secretkey")
     req.user=data;
  
    }

  next();
}


app.listen(PORT, ()=>{
    console.log(`Server is running on port ${PORT}`);
});
