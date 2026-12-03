module.exports = (res, statusCode, status, doc)=>{
    res.status(statusCode).json({
        status: status,
        data: {
            doc
        }
    })
}